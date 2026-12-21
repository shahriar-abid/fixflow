const Inspection = require('./inspection.model');
const Building = require('../buildings/building.model');
const User = require('../auth/user.model');
const Asset = require('../assets/asset.model');
const Request = require('../requests/request.model');
const { notify } = require('../notifications/notification.service');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../shared/uploadToCloudinary');
const { Counter } = require('../../shared/counter.model');
const AppError = require('../../shared/AppError');
const { isDemoMode } = require('../../shared/demoMode');
const weather = require('../../weather_api');

const demoEnabled = isDemoMode();
const phases = ['before', 'after'];

async function ownBuilding(user) {
  const building = await Building.findById(user.building);
  if (!building) throw new AppError(403, 'No building assigned');
  return building;
}

function assignedTo(id) {
  return { $or: phases.map(p => ({ [p + '.technician']: id })) };
}

function availableAssets(building) {
  return Asset.find({ building, status: { $ne: 'Retired' } }).select('code name location flat').populate('flat', 'no');
}

function assetLabel(a) {
  return [a.code, a.name, a.flat && 'Flat ' + a.flat.no, a.location].filter(Boolean).join(' · ');
}

async function list(user) {
  const manager = user.role === 'manager';
  const building = manager ? await ownBuilding(user) : null;
  const alerts = await Inspection.find(manager ? { building: building._id } : assignedTo(user._id))
    .sort({ createdAt: -1 }).populate('building', 'name address')
    .populate('before.technician after.technician', 'name')
    .populate('before.findings.request after.findings.request', 'code status').lean();
  if (!manager) {
    for (const alert of alerts) {
      for (const phase of phases) {
        if (!alert[phase]?.technician?._id.equals(user._id)) delete alert[phase];
      }
    }
    return { alerts };
  }
  const inspectors = await User.find({ role: 'technician', isActive: true }).select('name skills').sort('name');
  const assets = await availableAssets(building._id).sort('name').lean();
  return {
    assets: assets.map(a => ({ value: a._id, label: assetLabel(a) })),
    alerts, inspectors, demoEnabled, conditions: weather.conditions,
    building: building.name, point: weather.coordinates(building), forecast: building.forecast,
  };
}

async function scheduled(user) {
  const alerts = await Inspection.find(assignedTo(user._id)).select('condition demo startsAt endsAt building before.technician after.technician before.submittedAt after.submittedAt')
    .populate('building', 'name').sort('startsAt').lean();
  return alerts.flatMap(a => phases.filter(p => a[p]?.technician?.equals(user._id) && !a[p].submittedAt)
    .map(phase => ({
      id: a._id, condition: a.condition, demo: a.demo, building: a.building?.name, phase,
      at: phase === 'before' ? a.startsAt : a.endsAt,
    })));
}

async function action(user, { id, phase }, operation) {
  if (!phases.includes(phase)) throw new AppError(400, 'Invalid inspection phase');
  return Inspection.db.transaction(async session => {
    const filter = user.role === 'manager' ? { building: user.building || null } : { [phase + '.technician']: user._id };
    const alert = await Inspection.findOne({ _id: id, ...filter }).session(session);
    if (!alert) throw new AppError(404, 'Inspection unavailable');
    if (alert.cancelledAt) throw new AppError(409, 'Inspection cancelled');
    const result = await operation(alert, alert[phase], session);
    await alert.save({ session });
    return result;
  });
}

function assign(user, params, id) {
  return action(user, params, async (alert, stage, session) => {
    if (stage.submittedAt) throw new AppError(409, 'Report already submitted');
    if (typeof id !== 'string' || !await User.exists({ _id: id, role: 'technician', isActive: true }).session(session)) {
      throw new AppError(400, 'Choose an active technician');
    }
    if (stage.technician?.equals(id)) return;
    stage.technician = id;
    await notify(id, (alert.demo ? '[Demo] ' : '') + 'Inspect ' + params.phase + ' ' + alert.condition +
      ' on ' + alert.forecastDay + '. Open My schedule for details.', null, session);
  });
}

function decline(user, params, reason) {
  return action(user, params, async (alert, stage, session) => {
    if (stage.submittedAt) throw new AppError(409, 'Report already submitted');
    if (typeof reason !== 'string' || !reason.trim() || reason.length > 300) {
      throw new AppError(400, 'Give a reason of up to 300 characters.');
    }
    stage.technician = undefined;
    const building = await Building.findById(alert.building).session(session);
    if (building?.manager) await notify(building.manager, (alert.demo ? '[Demo] ' : '') +
      `${user.name} declined the ${params.phase} check for ${alert.condition} on ${alert.forecastDay}. ${reason.trim()}`, null, session);
  });
}

// Both phases use the same items. Preserve them once a report exists.
function requireUnreported(alert) {
  if (alert.before.submittedAt || alert.after.submittedAt) throw new AppError(409, 'A report has already been submitted.');
}

function changeItems(user, params, { label, removeId, assetId }) {
  return action(user, params, async (alert, _, session) => {
    requireUnreported(alert);
    if (removeId !== undefined) {
      const item = typeof removeId === 'string' && alert.items.id(removeId);
      if (!item || alert.items.length === 1) throw new AppError(400, 'Choose a valid item and keep at least one check.');
      alert.items.pull(item._id);
    } else {
      if (typeof label !== 'string' || !label.trim() || label.length > 300) throw new AppError(400, 'Enter an item of up to 300 characters.');
      const item = { label: label.trim(), area: 'Other', category: 'Other' };
      if (assetId) {
        const asset = typeof assetId === 'string' && await availableAssets(alert.building).findOne({ _id: assetId }).session(session);
        if (!asset) throw new AppError(400, 'Choose an available asset in your building.');
        item.asset = asset._id;
        item.label += ' · ' + assetLabel(asset);
        const jobs = await Request.find({ building: alert.building, asset: asset._id, status: { $nin: ['Cancelled', 'Rejected'] },
          title: { $not: /^\[Demo weather\]/ } }).select('title').sort('-createdAt').session(session).lean();
        item.previousJobs = jobs.length;
        item.lastIssue = jobs[0]?.title;
      }
      alert.items.push(item);
    }
  });
}

function cancel(user, params) {
  return action(user, params, async (alert, _, session) => {
    requireUnreported(alert);
    alert.cancelledAt = new Date();
    const technicians = new Set(phases.map(p => alert[p].technician?.toString()).filter(Boolean));
    for (const p of phases) alert[p].technician = undefined;
    for (const id of technicians) await notify(id, `${alert.condition} inspection on ${alert.forecastDay} cancelled.`, null, session);
  });
}

async function submit(user, params, body, files) {
  const { id, phase } = params;
  if (!phases.includes(phase)) throw new AppError(400, 'Invalid phase');
  const alert = await Inspection.findOne({ _id: id, [phase + '.technician']: user._id });
  if (!alert) throw new AppError(404, 'Inspection unavailable');
  if (alert[phase].submittedAt) throw new AppError(409, 'Report already submitted');
  if (!alert.demo && phase === 'after' && Date.now() < alert.endsAt) {
    throw new AppError(409, 'Wait until the forecast window ends to submit the after report.');
  }
  let rows;
  try { rows = JSON.parse(body.findings); } catch { throw new AppError(400, 'Invalid findings'); }
  if (!Array.isArray(rows) || rows.length !== alert.items.length) throw new AppError(400, 'Complete the checklist');
  const findings = alert.items.map((item, i) => {
    const row = rows[i];
    if (row?.item !== item.id || !['Good', 'Damaged', 'Not checked'].includes(row.condition) ||
        typeof row.notes !== 'string' || row.notes.length > 700 || (row.condition !== 'Good' && !row.notes.trim())) {
      throw new AppError(400, 'Check the condition and notes for ' + item.label);
    }
    return { item: item._id, condition: row.condition, notes: row.notes.trim(), photos: [] };
  });
  const uploaded = [];
  try {
    for (const file of files) {
      const row = findings.find(f => String(f.item) === file.originalname.split('.')[0]);
      if (!row) throw new AppError(400, 'Photo does not match a checklist item');
      const photo = await uploadToCloudinary(file, 'fixflow/inspections');
      uploaded.push(photo);
      row.photos.push(photo);
    }
    await action(user, params, async (current, stage, session) => {
      if (current.__v !== alert.__v) throw new AppError(409, 'Inspection changed. Refresh and try again.');
      if (stage.submittedAt) throw new AppError(409, 'Report already submitted');
      stage.findings = findings;
      stage.submittedAt = new Date();
      const building = await Building.findById(current.building).session(session);
      if (building?.manager) await notify(building.manager, (current.demo ? '[Demo] ' : '') +
        user.name + ' submitted the ' + phase + ' report for ' + current.condition + '. Review it in Weather.', null, session);
    });
  } catch (err) {
    await Promise.allSettled(uploaded.map(photo => deleteFromCloudinary(photo.publicId)));
    throw err;
  }
}

function review(user, params) {
  return action(user, params, async (_, stage) => {
    if (!stage.submittedAt) throw new AppError(409, 'No report submitted');
    stage.reviewedAt ||= new Date();
  });
}

function createRequest(user, params) {
  return action(user, params, async (alert, stage, session) => {
    const finding = stage.findings.find(row => row.item.equals(params.item));
    if (!stage.submittedAt || finding?.condition !== 'Damaged') throw new AppError(400, 'Select a damaged item');
    if (finding.request) return finding.request;
    const item = alert.items.id(finding.item);
    const asset = item.asset && await Asset.findOne({ _id: item.asset, building: alert.building }).session(session);
    if (item.asset && !asset) throw new AppError(409, 'This asset is no longer available');
    const counter = await Counter.findOneAndUpdate({ name: 'request' }, { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after', session });
    const source = (alert.demo ? '[Demo weather] ' : '') + alert.condition + ' - ' + params.phase + ' inspection';
    const request = new Request({
      building: alert.building, reportedBy: user._id, code: 'FX-' + (1000 + counter.seq),
      asset: item.asset, scope: asset?.flat ? 'flat' : 'common', flat: asset?.flat,
      area: asset?.flat ? undefined : item.area, billTo: asset?.flat ? 'occupant' : 'fund',
      category: item.category, priority: 'High',
      title: (source + ' - ' + item.label).slice(0, 120),
      description: source + ' (' + alert.forecastDay + '). ' + finding.notes,
      photos: finding.photos.map(({ url, publicId }) => ({ url, publicId })),
      statusHistory: [{ status: 'Submitted', by: user._id, note: 'Damage reported during ' + source }],
    });
    await request.save({ session });
    finding.request = request._id;
    stage.reviewedAt ||= new Date();
    return request._id;
  });
}

module.exports = { list, scheduled, ownBuilding, assign, decline, changeItems, cancel, submit, review, createRequest, demoEnabled };
