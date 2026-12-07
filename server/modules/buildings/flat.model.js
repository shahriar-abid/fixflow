const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const flatSchema = new mongoose.Schema(
  {
    building: { type: ObjectId, ref: 'Building', required: true },
    no: { type: String, required: true, trim: true },
    floor: { type: Number },
    // company-owned flats have the admin account as owner
    owner: { type: ObjectId, ref: 'User', required: true },
    // null = nobody lives there
    occupant: { type: ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

// no two flats with the same number in one building
flatSchema.index({ building: 1, no: 1 }, { unique: true });

module.exports = mongoose.model('Flat', flatSchema);
