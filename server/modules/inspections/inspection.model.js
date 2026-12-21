const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const phase = new mongoose.Schema({
  technician: { type: ObjectId, ref: 'User' },
  submittedAt: Date,
  reviewedAt: Date,
  findings: [{
    item: ObjectId,
    condition: { type: String, enum: ['Good', 'Damaged', 'Not checked'] },
    notes: String,
    photos: [{ url: String, publicId: String }],
    request: { type: ObjectId, ref: 'Request' },
  }],
}, { _id: false });

const schema = new mongoose.Schema({
  building: { type: ObjectId, ref: 'Building', required: true },
  condition: { type: String, required: true },
  demo: { type: Boolean, default: false },
  forecastDay: String,
  startsAt: Date,
  endsAt: Date,
  cancelledAt: Date,
  items: [{
    label: String, area: String, category: String,
    asset: { type: ObjectId, ref: 'Asset' },
    previousJobs: Number, lastIssue: String,
  }],
  before: { type: phase, default: () => ({}) },
  after: { type: phase, default: () => ({}) },
}, { timestamps: true, optimisticConcurrency: true });

// one live checklist per building, condition and day; demo ones can repeat
schema.index({ building: 1, condition: 1, forecastDay: 1 }, {
  unique: true, partialFilterExpression: { demo: false },
});
schema.index({ 'before.technician': 1 });
schema.index({ 'after.technician': 1 });
module.exports = mongoose.model('WeatherInspection', schema);
