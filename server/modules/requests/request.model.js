const mongoose = require('mongoose');
const {
  REQUEST_STATUS,
  CATEGORIES,
  PRIORITIES,
  COMMON_AREAS,
  REQUEST_SCOPES,
  HANDLERS,
  BILL_TO,
  RESCHEDULE_STATUSES,
  MAX_TITLE,
  MAX_DESCRIPTION,
} = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;

// used for inspectionVisit and repairVisit
const visitSchema = {
  at: { type: Date },
  endAt: { type: Date },
  calendarEventId: { type: String },
  calendarSynced: { type: Boolean },
};

const workPhoto = { url: String, publicId: String };
const workSchema = new mongoose.Schema({
  quote: { type: ObjectId, ref: 'Quote', required: true },
  version: { type: Number, default: 0 },
  startedAt: Date,
  labourMs: { type: Number, default: 0 },
  diagnosis: { type: String, trim: true, maxlength: 1000 },
  completionNotes: { type: String, trim: true, maxlength: 1500 },
  updates: [{ note: String, at: Date, technicianNote: Boolean }],
  buildingParts: [{ part: { type: ObjectId, ref: 'Part' }, name: String, quantity: Number }],
  broughtParts: [{ name: String, quantity: Number, unitCost: Number }],
  before: [workPhoto],
  after: [workPhoto],
  submittedAt: Date,
}, { _id: false });

// Member-1
const requestSchema = new mongoose.Schema(
  {
    // e.g. FX-1047
    code: { type: String, required: true, unique: true },

    reportedBy: { type: ObjectId, ref: 'User', required: true },
    building: { type: ObjectId, ref: 'Building', required: true },

    // scope flat: flat is set. scope common: area is set, floor is optional
    scope: { type: String, enum: REQUEST_SCOPES, required: true },
    flat: { type: ObjectId, ref: 'Flat', default: null },
    area: { type: String, enum: COMMON_AREAS },
    floor: { type: Number, default: null },
    asset: { type: ObjectId, ref: 'Asset', default: null },
    preventiveDue: Date,

    category: { type: String, enum: CATEGORIES, required: true },
    priority: { type: String, enum: PRIORITIES, required: true },
    title: { type: String, required: true, trim: true, maxlength: MAX_TITLE },
    description: { type: String, required: true, trim: true, maxlength: MAX_DESCRIPTION },

    // on Cloudinary; publicId is needed to delete a photo
    photos: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
      },
    ],

    // a note for the vendor, e.g. "Karim from CoolAir fixed it well last time"
    preferredTech: { type: String, trim: true, maxlength: 200 },
    handler: { type: String, enum: HANDLERS, default: 'manager' },
    billTo: { type: String, enum: BILL_TO, required: true },

    // changed only through changeStatus() in request.status.js
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUS),
      default: REQUEST_STATUS.SUBMITTED,
    },

    // the timeline
    statusHistory: [
      {
        status: { type: String, enum: Object.values(REQUEST_STATUS), required: true },
        by: { type: ObjectId, ref: 'User' },
        note: { type: String, trim: true },
        at: { type: Date, default: Date.now },
      },
    ],

    rejectReason: { type: String, trim: true },
    cancelReason: { type: String, trim: true },

    // residents who pressed "Me too" on a common-area issue
    meToo: [{ type: ObjectId, ref: 'User' }],

    // Member-2: dispatch
    vendor: { type: ObjectId, ref: 'User', default: null },
    technician: { type: ObjectId, ref: 'User', default: null },
    inspectionVisit: visitSchema,
    repairVisit: visitSchema,
    work: { type: workSchema, select: false },
    reschedule: {
      kind: { type: String, enum: ['inspection', 'repair'] },
      wantAt: { type: Date },
      reason: { type: String, trim: true, select: false },
      by: { type: ObjectId, ref: 'User' },
      status: { type: String, enum: RESCHEDULE_STATUSES },
    },

    // closing
    completedAt: { type: Date },
    reopen: {
      reason: { type: String, trim: true },
      at: { type: Date },
    },
    rating: {
      stars: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true },
    },
    vendorPaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// "My Requests": one resident's requests, newest first
requestSchema.index({ reportedBy: 1, createdAt: -1 });
// common-area issues of one building
requestSchema.index({ building: 1, scope: 1 });

// one automatic service request per asset and due date
requestSchema.index({ asset: 1, preventiveDue: 1 }, {
  unique: true, partialFilterExpression: { preventiveDue: { $type: 'date' } },
});

requestSchema.pre('init', function (data) {
  for (const visit of [data.inspectionVisit, data.repairVisit]) {
    if (visit?.at && !visit.endAt) visit.endAt = new Date(visit.at.getTime() + 60 * 60 * 1000);
  }
});

module.exports = mongoose.model('Request', requestSchema);
