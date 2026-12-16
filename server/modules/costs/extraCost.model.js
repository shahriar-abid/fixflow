const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;
const EXTRA_COST_STATUSES = ['Pending', 'Approved', 'Rejected'];

// Member-4: money a technician asks for on top of the accepted quote
const extraCostSchema = new mongoose.Schema(
  {
    request: { type: ObjectId, ref: 'Request', required: true },
    // whole taka
    amount: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, trim: true, maxlength: 300 },
    requestedBy: { type: ObjectId, ref: 'User', required: true },
    status: { type: String, enum: EXTRA_COST_STATUSES, default: 'Pending' },
    // the job's handler who approved or rejected it
    decidedBy: { type: ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

extraCostSchema.index({ request: 1, createdAt: 1 });

module.exports = mongoose.model('ExtraCost', extraCostSchema);
