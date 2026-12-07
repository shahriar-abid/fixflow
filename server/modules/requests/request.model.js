const mongoose = require('mongoose');
const { REQUEST_STATUS, CATEGORIES, PRIORITIES } = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;

// Member-1
const requestSchema = new mongoose.Schema(
  {
    // e.g. FX-1047
    code: { type: String, required: true, unique: true },

    resident: { type: ObjectId, ref: 'User', required: true },
    property: { type: ObjectId, ref: 'Property', required: true },
    unit: { type: ObjectId, ref: 'Unit', required: true },

    category: { type: String, enum: CATEGORIES, required: true },
    urgency: { type: String, enum: PRIORITIES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },

    // on Cloudinary; publicId is needed to delete a photo
    photos: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
      },
    ],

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

    cancelReason: { type: String, trim: true },

    rating: {
      stars: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true },
      at: { type: Date },
    },

    reopen: {
      reason: { type: String, trim: true },
      at: { type: Date },
    },
  },
  { timestamps: true }
);

// for "My Requests": one resident's requests, newest first
requestSchema.index({ resident: 1, createdAt: -1 });

module.exports = mongoose.model('Request', requestSchema);
