const mongoose = require('mongoose');
const { REQUEST_STATUS, CATEGORIES, URGENCY } = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;

// A maintenance request submitted by a resident (Member-1).
const requestSchema = new mongoose.Schema(
  {
    // Readable id shown in the app, e.g. "FX-1047" (made in request.service.js)
    code: { type: String, required: true, unique: true },

    // Who and where
    resident: { type: ObjectId, ref: 'User', required: true },
    property: { type: ObjectId, ref: 'Property', required: true },
    unit: { type: ObjectId, ref: 'Unit', required: true },

    // What
    category: { type: String, enum: CATEGORIES, required: true },
    urgency: { type: String, enum: URGENCY, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },

    // Up to 5 photos stored on Cloudinary. publicId is needed to delete one later.
    photos: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
      },
    ],

    // Where the request is in its lifecycle. Change it ONLY with changeStatus()
    // from request.status.js - that also writes statusHistory.
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUS),
      default: REQUEST_STATUS.SUBMITTED,
    },

    // Every status the request has been in: shown as the timeline (Module 2)
    statusHistory: [
      {
        status: { type: String, enum: Object.values(REQUEST_STATUS), required: true },
        by: { type: ObjectId, ref: 'User' },
        note: { type: String, trim: true },
        at: { type: Date, default: Date.now },
      },
    ],

    // Filled when the resident cancels (Module 1)
    cancelReason: { type: String, trim: true },

    // Filled in Module 3: resident rates the finished repair once
    rating: {
      stars: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true },
      at: { type: Date },
    },

    // Filled in Module 3: resident reopens within 7 days of completion
    reopen: {
      reason: { type: String, trim: true },
      at: { type: Date },
    },
  },
  { timestamps: true } // adds createdAt (submitted) and updatedAt (last update)
);

// "My Requests" looks up one resident's requests, newest first
requestSchema.index({ resident: 1, createdAt: -1 });

module.exports = mongoose.model('Request', requestSchema);
