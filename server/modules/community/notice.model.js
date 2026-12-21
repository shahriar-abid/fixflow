const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// news from the manager, e.g. "Water off Friday 10am-2pm"
const noticeSchema = new mongoose.Schema(
  {
    building: { type: ObjectId, ref: 'Building', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, required: true, trim: true, maxlength: 1000 },
    // hidden after this; null = stays
    until: { type: Date, default: null },
    createdBy: { type: ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

noticeSchema.index({ building: 1, createdAt: -1 });

module.exports = mongoose.model('Notice', noticeSchema);
