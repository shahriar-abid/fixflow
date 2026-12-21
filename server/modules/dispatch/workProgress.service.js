const AppError = require('../../shared/AppError');
const { REQUEST_STATUS: S, MAX_PHOTOS } = require('../../shared/constants');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../shared/uploadToCloudinary');
const { notify } = require('../notifications/notification.service');
const { changeStatus } = require('../requests/request.status');
const Request = require('../requests/request.model');
const Quote = require('../quotes/quote.model');
const Part = require('../parts/part.model');
const { lockTechnician } = require('./dispatch.service');
const { isDemoMode } = require('../../shared/demoMode');

const stages = ['before', 'after'];
const allowEarlyStart = isDemoMode();

async function findJob(user, id, session = null) {
  const job = await Request.findById(id).select('+work').session(session);
  if (!job) throw new AppError(404, 'Job not found');
  if (!job.technician?.equals(user._id) || !job.vendor?.equals(user.vendor)) {
    throw new AppError(403, 'This job is not assigned to you');
  }
  if (!job.repairVisit?.at || job.repairVisit.cancelledAt) throw new AppError(409, 'A repair visit must be scheduled first');
  const quote = await Quote.findOne({
    request: id, vendor: job.vendor, technician: user._id, status: 'Accepted',
  }).sort({ createdAt: -1 }).session(session);
  if (!quote) throw new AppError(409, 'No accepted quote was found for this repair and technician.');
  if (job.work && !job.work.quote.equals(quote._id)) job.work = undefined;
  return { job, quote };
}

function workState(job) {
  return { status: job.status, work: job.work, serverTime: new Date() };
}

async function getWork(user, id) {
  const { job, quote } = await findJob(user, id);
  const inventory = await Part.find({ building: job.building }).select('name partId stock').sort('name');
  return {
    ...workState(job), allowEarlyStart, inventory, diagnosis: quote.diagnosis, code: job.code,
    title: job.title, description: job.description, visit: job.repairVisit,
  };
}

function checkAction(job, action, version) {
  if (job.work?.submittedAt || ![S.REPAIR_SCHEDULED, S.IN_PROGRESS].includes(job.status)) {
    throw new AppError(409, 'This job cannot be edited');
  }
  if ((job.work?.version || 0) !== version) throw new AppError(409, 'This report changed. Refresh to see the latest version.');
  if (action === 'start') {
    if (job.work?.startedAt) throw new AppError(409, 'Work has already started');
    if (!allowEarlyStart && job.repairVisit.at > new Date()) throw new AppError(409, 'Wait until the scheduled repair time');
  } else if (job.status !== S.IN_PROGRESS || !job.work?.startedAt) {
    throw new AppError(409, 'Start work first');
  }
  if (action === 'submit' && job.repairVisit.at > new Date()) {
    throw new AppError(409, 'You can submit the report when the scheduled visit begins');
  }
}

async function startWork(job, quote, user, now, session) {
  const technician = await lockTechnician(user._id, job.vendor, session);
  if (!technician) throw new AppError(403, 'Technician unavailable');
  job.work = {
    quote: quote._id, startedAt: now, diagnosis: quote.diagnosis, version: 1,
    updates: [{ note: 'Work started', at: now }],
  };
  job.reschedule = undefined;
  if (job.status === S.REPAIR_SCHEDULED) await changeStatus(job, S.IN_PROGRESS, user._id, 'Work started');
  else await job.save();
}

function readDetails(value) {
  let data;
  try {
    data = JSON.parse(value);
  } catch {
    throw new AppError(400, 'Invalid work report');
  }
  if (!data || !Array.isArray(data.buildingParts) || !Array.isArray(data.broughtParts) || !Array.isArray(data.removed)) {
    throw new AppError(400, 'Invalid parts or photo list');
  }
  for (const field of ['diagnosis', 'progress', 'completionNotes']) {
    if (typeof data[field] !== 'string') throw new AppError(400, 'Invalid work notes');
    data[field] = data[field].trim();
  }
  if (data.diagnosis.length > 1000 || data.progress.length > 500 || data.completionNotes.length > 1500) {
    throw new AppError(400, 'Shorten your work notes');
  }
  const { labourHours, labourMinutes } = data;
  if (!Number.isSafeInteger(labourHours) || labourHours < 0 || !Number.isInteger(labourMinutes) || labourMinutes < 0 || labourMinutes > 59) {
    throw new AppError(400, 'Enter whole hours and minutes from 0 to 59');
  }
  data.labourMs = (labourHours * 60 + labourMinutes) * 60000;
  if (!Number.isSafeInteger(data.labourMs)) throw new AppError(400, 'Enter a valid labour duration');
  for (const row of [...data.buildingParts, ...data.broughtParts]) {
    if (!Number.isSafeInteger(row?.quantity) || row.quantity < 1) throw new AppError(400, 'Enter a positive whole quantity');
  }
  const ids = data.buildingParts.map((row) => row.part);
  if (ids.some((id) => typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) || new Set(ids).size !== ids.length) {
    throw new AppError(400, 'Select each building part only once');
  }
  data.broughtParts = data.broughtParts.map(({ name, quantity, unitCost }) => {
    if (typeof name !== 'string' || !name.trim() || name.length > 80 || !Number.isSafeInteger(unitCost) || unitCost < 0) {
      throw new AppError(400, 'Enter a part name and a non-negative cost in whole taka');
    }
    return { name: name.trim(), quantity, unitCost };
  });
  return data;
}

async function buildingParts(job, rows, submit, session) {
  const parts = [];
  for (const { part, quantity } of rows) {
    const filter = { _id: part, building: job.building };
    const item = await Part.findOne(filter).select('name stock').session(session);
    if (!item) throw new AppError(400, 'Select a part from this building');
    if (submit) {
      const movement = { action: 'Consume', change: -quantity, reason: `Repair ${job.code}`, by: job.technician };
      const result = await Part.updateOne({ ...filter, stock: { $gte: quantity } }, {
        $inc: { stock: -quantity }, $push: { movements: movement },
      }, { session });
      if (!result.modifiedCount) throw new AppError(409, `Only ${item.stock} of ${item.name} available. Check the quantity.`);
    }
    parts.push({ part, name: item.name, quantity });
  }
  return parts;
}

async function updateWork(user, id, action, body, files = {}) {
  const editing = action === 'save' || action === 'submit';
  const submit = action === 'submit';
  const uploaded = [];
  const removed = [];
  const now = new Date();
  let details;
  const photos = { before: [], after: [] };

  try {
    if (editing) {
      const { job } = await findJob(user, id);
      checkAction(job, action, body.version);
      details = readDetails(body.details);
      if (submit && (!details.diagnosis || !details.completionNotes)) {
        throw new AppError(400, 'Enter the diagnosis and completion notes');
      }
      if (submit && !details.labourMs) throw new AppError(400, 'Enter the time spent on the repair');
      for (const stage of stages) {
        for (const photo of job.work[stage]) {
          if (details.removed.includes(photo.publicId)) removed.push(photo.publicId);
          else photos[stage].push(photo.toObject());
        }
        const count = photos[stage].length + (files[stage]?.length || 0);
        if (count > MAX_PHOTOS) throw new AppError(400, `Add up to ${MAX_PHOTOS} ${stage} photos`);
      }
      for (const stage of stages) {
        for (const file of files[stage] || []) {
          const photo = await uploadToCloudinary(file, `fixflow/work/${stage}`);
          uploaded.push(photo.publicId);
          photos[stage].push(photo);
        }
      }
    }

    const result = await Request.db.transaction(async (session) => {
      const { job, quote } = await findJob(user, id, session);
      checkAction(job, action, body.version);
      if (!editing) {
        await startWork(job, quote, user, now, session);
        return workState(job);
      }

      const work = job.work;
      work.labourMs = details.labourMs;
      work.diagnosis = details.diagnosis;
      work.completionNotes = details.completionNotes;
      work.broughtParts = details.broughtParts;
      work.buildingParts = await buildingParts(job, details.buildingParts, submit, session);
      work.before = photos.before;
      work.after = photos.after;
      if (details.progress) work.updates.push({ at: now, note: details.progress, technicianNote: true });
      work.version++;
      if (submit) {
        work.submittedAt = now;
        await changeStatus(job, S.PENDING_VERIFICATION, user._id, 'Repair report submitted for verification');
        await notify(job.reportedBy, `${job.code}: the technician submitted a repair report. Please review the work.`, id, session);
      } else {
        await job.save();
      }
      return workState(job);
    });
    await Promise.allSettled(removed.map(deleteFromCloudinary));
    return result;
  } catch (err) {
    await Promise.allSettled(uploaded.map(deleteFromCloudinary));
    throw err;
  }
}

module.exports = { getWork, updateWork };
