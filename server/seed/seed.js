// npm run seed - wipes the database and fills it with test data
require('dotenv').config();
const mongoose = require('mongoose');

const connectDB = require('../config/db');
const User = require('../modules/auth/user.model');
const Building = require('../modules/buildings/building.model');
const Flat = require('../modules/buildings/flat.model');
const Request = require('../modules/requests/request.model');
const Notification = require('../modules/notifications/notification.model');
const { Counter } = require('../shared/counter.model');

const PASSWORD = 'Pass@1234';

const buildings = [
  { name: 'Green View Residence', area: 'Dhanmondi', address: 'House 14, Road 27, Dhanmondi, Dhaka 1209', serviceCharge: 3500 },
  { name: 'Lake Tower', area: 'Gulshan', address: 'House 12, Road 55, Gulshan 2, Dhaka 1212', serviceCharge: 5000 },
];

const residentNames = ['Rahim Uddin', 'Tania Sultana', 'Sabbir Ahmed', 'Mitu Das'];

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed: NODE_ENV is production');
    process.exit(1);
  }

  await connectDB();
  await Promise.all([
    User.deleteMany(),
    Building.deleteMany(),
    Flat.deleteMany(),
    Request.deleteMany(),
    Notification.deleteMany(),
    Counter.deleteMany(),
  ]);

  // create, not insertMany: the model hashes the password on save
  const admin = await User.create({ name: 'Shapla Properties Ltd.', email: 'admin@fixflow.test', password: PASSWORD, role: 'admin' });

  let flatCount = 0;
  for (let b = 0; b < buildings.length; b++) {
    const building = await Building.create(buildings[b]);

    const manager = await User.create({
      name: `Manager ${b + 1}`,
      email: `manager${b + 1}@fixflow.test`,
      password: PASSWORD,
      role: 'manager',
      building: building._id,
    });
    building.manager = manager._id;
    await building.save();

    // 3 floors x 2 flats, all owned by the company for now
    for (let floor = 2; floor <= 4; floor++) {
      for (const side of ['A', 'B']) {
        await Flat.create({ building: building._id, no: `${floor}${side}`, floor, owner: admin._id });
        flatCount++;
      }
    }
  }

  // residents move into the first flats of the first building
  const firstBuilding = await Building.findOne({ name: buildings[0].name });
  const flats = await Flat.find({ building: firstBuilding._id }).sort('no');
  for (let i = 0; i < residentNames.length; i++) {
    const resident = await User.create({
      name: residentNames[i],
      email: `resident${i + 1}@fixflow.test`,
      password: PASSWORD,
      role: 'resident',
      walletBalance: 50000,
    });
    flats[i].occupant = resident._id;
    await flats[i].save();
  }

  // one account for each of the other roles
  const owner = await User.create({ name: 'Nusrat Jahan', email: 'owner1@fixflow.test', password: PASSWORD, role: 'owner' });
  flats[5].owner = owner._id;
  await flats[5].save();

  const vendor = await User.create({ name: 'CoolAir Solutions', email: 'vendor1@fixflow.test', password: PASSWORD, role: 'vendor', services: ['HVAC', 'Appliance'] });
  await User.create({ name: 'Karim Hossain', email: 'tech1@fixflow.test', password: PASSWORD, role: 'technician', vendor: vendor._id, skills: ['AC repair', 'Gas refill'] });

  console.log(`Seeded: ${buildings.length} buildings, ${flatCount} flats, ${4 + buildings.length + residentNames.length} users`);
  console.log(`All test accounts use the password: ${PASSWORD}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
