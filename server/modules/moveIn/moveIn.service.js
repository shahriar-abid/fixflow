const AppError = require('../../shared/AppError');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../shared/uploadToCloudinary');
const Asset = require('../assets/asset.model');
const { createAsset } = require('../assets/asset.service');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');
const Flat = require('../buildings/flat.model');
const { notify } = require('../notifications/notification.service');
const MoveInCheck = require('./moveInCheck.model');

async function findMyFlat(resident) {
  const flat = await Flat.findOne({ occupant: resident._id }).populate('building', 'name');
  if (!flat) throw new AppError(409, 'You are not linked to a flat yet. Ask your building manager.');
  return flat;
}

function findAppliances(flat) {
  return Asset.find({ flat: flat._id, status: { $ne: 'Retired' } }).sort('code').select('code name type location');
}

// the resident's page: the flat's appliances, and the check if it is already done
async function getMine(resident) {
  const flat = await findMyFlat(resident);
  const [assets, check] = await Promise.all([
    findAppliances(flat),
    MoveInCheck.findOne({ flat: flat._id, by: resident._id }),
  ]);
  return { flat, assets, check };
}

// items: [{ asset, condition }], newItems: [{ name, type }]
// files: photos named "item-<asset id>" or "new-<position in newItems>"
async function submit(resident, { items, newItems }, files) {
  const flat = await findMyFlat(resident);
  if (await MoveInCheck.exists({ flat: flat._id, by: resident._id })) {
    throw new AppError(409, 'You already sent the move-in check of this flat');
  }

  const assets = await findAppliances(flat);
  if (items.length !== assets.length || !assets.every((asset) => items.some((item) => item.asset === asset.id))) {
    throw new AppError(400, 'Mark every appliance on the list. Refresh the page if the list changed.');
  }

  const uploaded = [];
  async function uploadPhoto(fieldName) {
    const file = files.find((one) => one.fieldname === fieldName);
    if (!file) return undefined;
    const photo = await uploadToCloudinary(file, 'fixflow/move-in');
    uploaded.push(photo.publicId);
    return photo;
  }

  let check;
  try {
    const checkedItems = [];
    for (const asset of assets) {
      const { condition } = items.find((item) => item.asset === asset.id);
      checkedItems.push({ asset: asset._id, name: asset.name, condition, photo: await uploadPhoto(`item-${asset.id}`) });
    }
    const foundItems = [];
    for (let i = 0; i < newItems.length; i++) {
      const { name, type } = newItems[i];
      foundItems.push({ name, type, photo: await uploadPhoto(`new-${i}`) });
    }
    check = await MoveInCheck.create({ flat: flat._id, by: resident._id, items: checkedItems, newItems: foundItems });
  } catch (err) {
    // nothing was saved, so do not leave the photos behind
    await Promise.allSettled(uploaded.map(deleteFromCloudinary));
    throw err;
  }

  // the manager and the flat's owner hear about it; the company is the admin account, the manager acts for it
  const building = await Building.findById(flat.building._id);
  const owner = await User.findById(flat.owner);
  const text = `Flat ${flat.no}: ${resident.name} sent the move-in check.`;
  if (building.manager) await notify(building.manager, text);
  if (owner.role !== 'admin' && !owner._id.equals(resident._id)) await notify(owner._id, text);

  return check;
}

function managesFlat(user, flat) {
  return user.role === 'manager' && Boolean(user.building) && flat.building.equals(user.building);
}

// every check of one flat, newest first: for its manager and its owner
async function listForFlat(user, flatId) {
  const flat = await Flat.findById(flatId);
  if (!flat) throw new AppError(404, 'Flat not found');
  if (!managesFlat(user, flat) && !flat.owner.equals(user._id)) {
    throw new AppError(403, 'You cannot see the move-in check of this flat');
  }
  return MoveInCheck.find({ flat: flat._id }).sort({ createdAt: -1 }).populate('by', 'name');
}

// an approved item becomes an asset of the flat
async function answerNewItem(manager, checkId, itemId, decision) {
  const check = await MoveInCheck.findById(checkId).populate('flat');
  if (!check) throw new AppError(404, 'Move-in check not found');
  if (!managesFlat(manager, check.flat)) throw new AppError(403, 'This flat is not in your building');

  // changes it only if it is still Pending, so two clicks cannot add two assets
  const updated = await MoveInCheck.findOneAndUpdate(
    { _id: check._id, newItems: { $elemMatch: { _id: itemId, status: 'Pending' } } },
    { $set: { 'newItems.$.status': decision } },
    { returnDocument: 'after' }
  );
  if (!updated) throw new AppError(409, 'This item was already answered');

  const item = updated.newItems.id(itemId);
  if (decision === 'Approved') {
    await createAsset(manager, { name: item.name, type: item.type, flat: check.flat._id });
  }
  await notify(check.by, `Flat ${check.flat.no}: "${item.name}" from your move-in check was ${decision.toLowerCase()}.`);
  return updated;
}

module.exports = { getMine, submit, listForFlat, answerNewItem };
