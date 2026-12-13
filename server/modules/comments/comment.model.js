const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

// Member-1
const commentSchema = new mongoose.Schema(
  {
    request: { type: ObjectId, ref: 'Request', required: true },
    author: { type: ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

// one request's comments, oldest first
commentSchema.index({ request: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', commentSchema);
