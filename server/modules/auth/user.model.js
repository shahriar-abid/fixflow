const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES, SKILLS } = require('../../shared/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    phone: { type: String, trim: true },
    role: { type: String, enum: ROLES, default: 'resident' },
    isActive: { type: Boolean, default: true },

    // Residents only: the flat they live in
    unit: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit' },

    // Technicians only
    skills: [{ type: String, enum: SKILLS }],
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Hash the password whenever it is set or changed
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);
