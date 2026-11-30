const AppError = require('../../shared/AppError');
const { REQUEST_STATUS } = require('../../shared/constants');
const { nextNumber } = require('../../shared/counter.model');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../shared/uploadToCloudinary');
const Unit = require('../properties/unit.model');
const Request = require('./request.model');
const { changeStatus } = require('./request.status');

const MAX_PHOTOS = 5;
const PHOTO_FOLDER = 'fixflow/requests';

// ---------- helpers ----------

// Loads a request with the names the website shows (property, unit, people).
function findRequestForClient(id) {
  return Request.findById(id)
    .populate('property', 'name area address')
    .populate('unit', 'unitNo floor')
    .populate('resident', 'name email phone')
    .populate('statusHistory.by', 'name role');
}

// Uploads the files multer gave us, one by one, and returns [{ url, publicId }].
async function uploadPhotos(files = []) {
  const photos = [];
  for (const file of files) {
    photos.push(await uploadToCloudinary(file.buffer, PHOTO_FOLDER));
  }
  return photos;
}

// Loads a request the logged-in resident wants to CHANGE (edit or cancel).
// 404 if it does not exist, 403 if it belongs to someone else.
async function findOwnRequest(user, id) {
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.resident.equals(user._id)) {
    throw new AppError(403, 'You can only change your own requests');
  }
  return request;
}

// ---------- Module 1: submit, view, edit, cancel ----------

// POST /api/requests
async function createRequest(user, data, files) {
  const { property, unit, category, urgency, title, description } = data;

  // A resident can only report problems in the flat they live in
  if (!user.unit) throw new AppError(403, 'Your account is not linked to a unit');
  if (String(unit) !== String(user.unit)) {
    throw new AppError(403, 'You can only submit requests for your own unit');
  }
  const unitDoc = await Unit.findById(user.unit);
  if (String(property) !== String(unitDoc.property)) {
    throw new AppError(403, 'Your unit is not in the selected property');
  }

  const photos = await uploadPhotos(files);
  // 1 -> FX-1001, 2 -> FX-1002 ... (starting at 1000 keeps codes 4 digits long)
  const code = `FX-${1000 + (await nextNumber('request'))}`;

  // The first timeline entry is written here, not with changeStatus(),
  // because a new request has no "previous" status to move from.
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

// GET /api/requests/mine?page=1&limit=10
async function listMyRequests(user, { page, limit }) {
  const filter = { resident: user._id };

  // Run both queries at the same time: one page of requests + the total count
  const [requests, total] = await Promise.all([
    Request.find(filter)
      .sort({ createdAt: -1 }) // newest first
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('property', 'name')
      .populate('unit', 'unitNo'),
    Request.countDocuments(filter),
  ]);

  return { requests, meta: { page, limit, total } };
}

// GET /api/requests/:id
async function getRequestById(user, id) {
  const request = await findRequestForClient(id);
  if (!request) throw new AppError(404, 'Request not found');

  // Residents see only their own. Managers and admins see all.
  // (Member-2 will let the assigned technician see it through the work order.)
  if (user.role === 'resident' && !request.resident._id.equals(user._id)) {
    throw new AppError(403, 'You can only view your own requests');
  }
  return request;
}

// PATCH /api/requests/:id
// data: any of category, urgency, title, description, removePhotos (publicIds)
// files: new photos to add
async function updateRequest(user, id, data, files = []) {
  const request = await findOwnRequest(user, id);

  // Edit is locked once the manager starts the review
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, `You can only edit a request while it is ${REQUEST_STATUS.SUBMITTED}`);
  }

  // Only change the fields that were sent
  for (const field of ['category', 'urgency', 'title', 'description']) {
    if (data[field] !== undefined) request[field] = data[field];
  }

  // Photos: drop the removed ones, then check the total before uploading new ones
  const removeIds = data.removePhotos || [];
  const keptPhotos = request.photos.filter((p) => !removeIds.includes(p.publicId));
  // Only photos that really belong to THIS request may be deleted from Cloudinary
  const removedPhotos = request.photos.filter((p) => removeIds.includes(p.publicId));
  if (keptPhotos.length + files.length > MAX_PHOTOS) {
    throw new AppError(400, 'Validation failed', [
      { field: 'photos', message: `A request can have at most ${MAX_PHOTOS} photos` },
    ]);
  }
  const newPhotos = await uploadPhotos(files);
  request.photos = [...keptPhotos, ...newPhotos];

  await request.save();

  // Delete the removed photos from Cloudinary only after the save worked.
  // If Cloudinary fails here, the request is still correct, so we just log it.
  for (const photo of removedPhotos) {
    deleteFromCloudinary(photo.publicId).catch((err) => console.error('Cloudinary delete failed:', err.message));
  }

  return findRequestForClient(request._id);
}

// PATCH /api/requests/:id/cancel
async function cancelRequest(user, id, reason) {
  const request = await findOwnRequest(user, id);

  // Only a Submitted request can be cancelled (the ALLOWED map in
  // request.status.js also blocks it, but this message is clearer)
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, `You can only cancel a request while it is ${REQUEST_STATUS.SUBMITTED}`);
  }

  request.cancelReason = reason;
  await changeStatus(request, REQUEST_STATUS.CANCELLED, user._id, reason); // saves too

  return findRequestForClient(request._id);
}

module.exports = { createRequest, listMyRequests, getRequestById, updateRequest, cancelRequest };
