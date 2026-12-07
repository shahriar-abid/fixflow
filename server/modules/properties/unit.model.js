const mongoose = require('mongoose');

const unitSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    unitNo: { type: String, required: true, trim: true },
    floor: { type: Number },
  },
  { timestamps: true }
);

// no two flats with the same number in one building
unitSchema.index({ property: 1, unitNo: 1 }, { unique: true });

module.exports = mongoose.model('Unit', unitSchema);
