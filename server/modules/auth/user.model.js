const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES, CATEGORIES } = require('../../shared/constants');

const { ObjectId } = mongoose.Schema.Types;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ROLES, required: true },
    isActive: { type: Boolean, default: true },

    // managers: the building they run
    building: { type: ObjectId, ref: 'Building' },

    // vendors: what kinds of repair they do
    services: [{ type: String, enum: CATEGORIES }],

    // technicians: the vendor account they work for, and free-text skills
    vendor: { type: ObjectId, ref: 'User' },
    skills: [{ type: String, trim: true }],
    googleCalendarToken: { type: String, select: false },

    // owners on the committee: their title, e.g. "Secretary"
    committee: { type: String, trim: true },

    telegramChatId: { type: String },
    // one-time code from "Connect Telegram", sent back to the bot with /start
    telegramCode: { type: String },
    telegramCodeExpires: { type: Date },
    // demo money, whole taka
    walletBalance: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// hash the password when it is set or changed
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);
