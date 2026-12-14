const mongoose = require('mongoose');
const { STOCK_ACTIONS } = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;

const movementSchema = new mongoose.Schema({
  action: { type: String, enum: STOCK_ACTIONS, required: true },
  change: { type: Number, required: true },
  reason: { type: String, trim: true, maxlength: 200 },
  by: { type: ObjectId, ref: 'User', required: true },
  at: { type: Date, default: Date.now },
});

const partSchema = new mongoose.Schema(
  {
    building: { type: ObjectId, ref: 'Building', required: true },
    partId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, trim: true, maxlength: 80 },
    vendor: { type: String, trim: true, maxlength: 80 },
    location: { type: String, trim: true, maxlength: 80 },
    stock: { type: Number, min: 0, default: 0 },
    minStock: { type: Number, min: 0, required: true },
    unitCost: { type: Number, min: 0, required: true },
    movements: [movementSchema],
  },
  { timestamps: true }
);

partSchema.index({ building: 1, name: 1 });

module.exports = mongoose.model('Part', partSchema);
