const AppError = require('../../shared/AppError');
const { REQUEST_STATUS } = require('../../shared/constants');
const { nextNumber } = require('../../shared/counter.model');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../shared/uploadToCloudinary');
const Unit = require('../properties/unit.model');
const Request = require('./request.model');
const { changeStatus } = require('./request.status');

const MAX_PHOTOS = 5;
const PHOTO_FOLDER = 'fixflow/requests';

// a request with the names the pages show
function findRequestForClient(id) {
  return Request.findById(id)
    .populate('property', 'name area address')
    .populate('unit', 'unitNo floor')
    .populate('resident', 'name email phone')
    .populate('statusHistory.by', 'name role');
}

// returns [{ url, publicId }]
async function uploadPhotos(files = []) {
  const photos = [];
  for (const file of files) {
    photos.push(await uploadToCloudinary(file, PHOTO_FOLDER));
  }
  return photos;
}

// for edit and cancel: 404 if missing, 403 if someone else's
async function findOwnRequest(user, id) {
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.resident.equals(user._id)) {
    throw new AppError(403, 'You can only change your own requests');
  }
  return request;
}

async function createRequest(user, data, files) {
  const { property, unit, category, urgency, title, description } = data;

  // only for the flat they live in
  if (!user.unit) throw new AppError(403, 'Your account is not linked to a unit');
  if (String(unit) !== String(user.unit)) {
    throw new AppError(403, 'You can only submit requests for your own unit');
  }
  const unitDoc = await Unit.findById(user.unit);
  if (String(property) !== String(unitDoc.property)) {
    throw new AppError(403, 'Your unit is not in the selected property');
  }

  const photos = await uploadPhotos(files);
  // 1 -> FX-1001
  const code = `FX-${1000 + (await nextNumber('request'))}`;

  // first history entry is written here: there is no status to move from yet
  const request = await Request.create({
    code,
    resident: user._id,
    property,
    unit,
    category,
    urgency,
    title,
    description,
    photos,
    status: REQUEST_STATUS.SUBMITTED,
    statusHistory: [{ status: REQUEST_STATUS.SUBMITTED, by: user._id, note: 'Request submitted' }],
  });

  return findRequestForClient(request._id);
}

async function listMyRequests(user, { page, limit }) {
  const filter = { resident: user._id };

  // one page of requests and the total count, at the same time
  const [requests, total] = await Promise.all([
    Request.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('property', 'name')
      .populate('unit', 'unitNo'),
    Request.countDocuments(filter),
  ]);

  return { requests, meta: { page, limit, total } };
}

async function getRequestById(user, id) {
  const request = await findRequestForClient(id);
  if (!request) throw new AppError(404, 'Request not found');

  // residents see only their own
  if (user.role === 'resident' && !request.resident._id.equals(user._id)) {
    throw new AppError(403, 'You can only view your own requests');
  }
  return request;
}

// data: category, urgency, title, description, removePhotos (publicIds)
async function updateRequest(user, id, data, files = []) {
  const request = await findOwnRequest(user, id);

  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, `You can only edit a request while it is ${REQUEST_STATUS.SUBMITTED}`);
  }

  // only the fields that were sent
  for (const field of ['category', 'urgency', 'title', 'description']) {
    if (data[field] !== undefined) request[field] = data[field];
  }

  const removeIds = data.removePhotos || [];
  const keptPhotos = request.photos.filter((p) => !removeIds.includes(p.publicId));
  // only this request's own photos may be deleted
  const removedPhotos = request.photos.filter((p) => removeIds.includes(p.publicId));
  if (keptPhotos.length + files.length > MAX_PHOTOS) {
    throw new AppError(400, 'Validation failed', [
      { field: 'photos', message: `A request can have at most ${MAX_PHOTOS} photos` },
    ]);
  }
  const newPhotos = await uploadPhotos(files);
  request.photos = [...keptPhotos, ...newPhotos];

  await request.save();

  // after the save; if Cloudinary fails the request is still correct
  for (const photo of removedPhotos) {
    deleteFromCloudinary(photo.publicId).catch((err) => console.error('Cloudinary delete failed:', err.message));
  }

  return findRequestForClient(request._id);
}

async function cancelRequest(user, id, reason) {
  const request = await findOwnRequest(user, id);

  // changeStatus blocks this too, but this message is clearer
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, `You can only cancel a request while it is ${REQUEST_STATUS.SUBMITTED}`);
  }

  request.cancelReason = reason;
  await changeStatus(request, REQUEST_STATUS.CANCELLED, user._id, reason);

  return findRequestForClient(request._id);
}

module.exports = { createRequest, listMyRequests, getRequestById, updateRequest, cancelRequest };
