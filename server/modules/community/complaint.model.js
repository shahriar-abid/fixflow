const mongoose = require('mongoose');
const { COMPLAINT_STATUSES } = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;

// a problem that is not a repair: noise, parking, a guard, a building rule
const complaintSchema = new mongoose.Schema(
  {
    building: { type: ObjectId, ref: 'Building', required: true },
    by: { type: ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: COMPLAINT_STATUSES, default: 'Open' },
    // the author and the manager talk here
    thread: [
      {
        by: { type: ObjectId, ref: 'User', required: true },
        text: { type: String, required: true, trim: true, maxlength: 500 },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

complaintSchema.index({ building: 1, createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
