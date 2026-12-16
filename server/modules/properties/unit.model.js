const mongoose = require('mongoose');

// A flat inside a property.
const unitSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    unitNo: { type: String, required: true, trim: true }, // e.g. A-3
    floor: { type: Number },
  },
  { timestamps: true }
);

// The same flat number cannot exist twice in one building
unitSchema.index({ property: 1, unitNo: 1 }, { unique: true });

module.exports = mongoose.model('Unit', unitSchema);
