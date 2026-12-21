const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// something for the building to decide together
const topicSchema = new mongoose.Schema(
  {
    building: { type: ObjectId, ref: 'Building', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    details: { type: String, trim: true, maxlength: 1000 },
    suggestedBy: { type: ObjectId, ref: 'User', required: true },
    // the complaint it came from; complaints are private, so this is never sent to the pages
    complaint: { type: ObjectId, ref: 'Complaint', default: null, select: false },

    // null = a possible topic, waiting for a meeting
    meeting: { type: ObjectId, ref: 'Meeting', default: null },

    // filled in by a committee member during the meeting
    decision: { type: String, trim: true, maxlength: 1000 },
    decidedBy: { type: ObjectId, ref: 'User', default: null },
    actions: [
      {
        what: { type: String, required: true, trim: true, maxlength: 200 },
        who: { type: String, required: true, trim: true, maxlength: 80 },
        by: { type: Date, required: true },
      },
    ],
  },
  { timestamps: true }
);

topicSchema.index({ building: 1, meeting: 1 });

module.exports = mongoose.model('Topic', topicSchema);
