const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// a town-hall meeting of one building; its agenda is the topics that point to it
const meetingSchema = new mongoose.Schema(
  {
    building: { type: ObjectId, ref: 'Building', required: true },
    at: { type: Date, required: true },
    place: { type: String, required: true, trim: true, maxlength: 120 },
    status: { type: String, enum: ['Planned', 'Held'], default: 'Planned' },
    notes: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

// one next meeting per building
meetingSchema.index({ building: 1 }, { unique: true, partialFilterExpression: { status: 'Planned' } });

module.exports = mongoose.model('Meeting', meetingSchema);
