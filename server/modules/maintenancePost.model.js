const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const author = { type: ObjectId, ref: 'User', required: true };
const poll = new mongoose.Schema({
  options: [{ label: String, cost: Number }],
  deadline: { type: Date, required: true },
  // user id -> option number, so one vote per person, also with several flats
  votes: { type: Map, of: Number, default: {} },
  history: [{ author, status: String, note: String, at: { type: Date, default: Date.now } }],
}, { _id: false });

const post = new mongoose.Schema({
  building: { type: ObjectId, ref: 'Building', required: true },
  author,
  title: { type: String, required: true, maxlength: 120 },
  text: String,
  photos: [{ url: String, publicId: String }],
  reactions: { type: Map, of: Number, default: {} },
  comments: [{ author, text: String, at: { type: Date, default: Date.now } }],
  poll,
}, { timestamps: true });

post.index({ building: 1, createdAt: -1 });
module.exports = mongoose.model('MaintenancePost', post);
