// npm run seed -- --yes - wipes the database and fills it with the sample story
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

// everything created here, by key: data.users.rahim, data.flats['5B'],
// data.buildings.greenView, data.requests['FX-1047']
const data = { users: {}, buildings: {}, flats: {}, requests: {} };

// the key is also the email: rahim -> rahim@fixflow.test
// create, not insertMany: the model hashes the password on save
async function addUser(key, fields) {
  data.users[key] = await User.create({ ...fields, email: `${key}@fixflow.test`, password: PASSWORD });
}

async function seedBuildings() {
  data.buildings.greenView = await Building.create({
    name: 'Green View Residence',
    area: 'Dhanmondi',
    address: 'House 14, Road 27, Dhanmondi, Dhaka 1209',
    serviceCharge: 3500,
    telegramChannel: '@green_view_residence',
  });
  data.buildings.lakeTower = await Building.create({
    name: 'Lake Tower',
    area: 'Gulshan',
    address: 'House 12, Road 55, Gulshan 2, Dhaka 1212',
    serviceCharge: 5000,
  });
}

async function seedPeople() {
  // the admin account is the company itself
  await addUser('admin', { name: 'Shapla Properties Ltd.', role: 'admin', walletBalance: 50000 });

  await addUser('farhana', { name: 'Farhana Akter', role: 'manager', phone: '01711-480220', building: data.buildings.greenView._id });
  data.buildings.greenView.manager = data.users.farhana._id;
  await data.buildings.greenView.save();

  await addUser('rahim', { name: 'Rahim Uddin', role: 'resident', phone: '01712-334455', walletBalance: 60000 });
  await addUser('tania', { name: 'Tania Sultana', role: 'resident', phone: '01819-201030', walletBalance: 48000 });
  await addUser('sabbir', { name: 'Sabbir Ahmed', role: 'resident', phone: '01913-775500', committee: 'Secretary', walletBalance: 40000 });
  await addUser('hasan', { name: 'Mahmud Hasan', role: 'resident', committee: 'Treasurer', walletBalance: 30000 });
  await addUser('mitu', { name: 'Mitu Das', role: 'resident', walletBalance: 45000 });
  await addUser('nusrat', { name: 'Nusrat Jahan', role: 'owner', phone: '01715-600700', committee: 'President', walletBalance: 20000 });
}

async function seedVendors() {
  await addUser('coolair', { name: 'CoolAir Solutions', role: 'vendor', phone: '01711-234567', services: ['HVAC', 'Appliance'] });
  await addUser('pipefix', { name: 'PipeFix BD', role: 'vendor', phone: '01819-456123', services: ['Plumbing'] });
  await addUser('volt', { name: 'Volt Electric Services', role: 'vendor', phone: '01912-778899', services: ['Electrical'] });
  await addUser('lifttech', { name: 'LiftTech Engineering', role: 'vendor', phone: '01755-102030', services: ['Lift', 'Electrical'] });

  await addUser('karim', { name: 'Karim Hossain', role: 'technician', vendor: data.users.coolair._id, skills: ['AC repair', 'Gas refill'] });
  await addUser('jamal', { name: 'Jamal Uddin', role: 'technician', vendor: data.users.coolair._id, skills: ['AC servicing', 'Fridge'] });
  await addUser('rana', { name: 'Rana Mia', role: 'technician', vendor: data.users.pipefix._id, skills: ['Pipes', 'Bathroom fittings'] });
  await addUser('sohel', { name: 'Sohel Rana', role: 'technician', vendor: data.users.volt._id, skills: ['Wiring', 'Lights'] });
  await addUser('imran', { name: 'Imran Kabir', role: 'technician', vendor: data.users.lifttech._id, skills: ['Lift motors', 'Door sensors'] });
}

// owner and occupant are keys of data.users; occupant null = vacant
const greenViewFlats = [
  { no: '2A', floor: 2, owner: 'admin', occupant: null },
  { no: '3A', floor: 3, owner: 'sabbir', occupant: 'sabbir' },
  { no: '4A', floor: 4, owner: 'hasan', occupant: 'hasan' },
  { no: '5B', floor: 5, owner: 'nusrat', occupant: 'rahim' },
  { no: '6B', floor: 6, owner: 'admin', occupant: 'tania' },
  { no: '7A', floor: 7, owner: 'nusrat', occupant: null },
  { no: '8A', floor: 8, owner: 'admin', occupant: null },
  { no: '9B', floor: 9, owner: 'admin', occupant: 'mitu' },
];

async function seedFlats() {
  for (const flat of greenViewFlats) {
    let occupantId = null;
    if (flat.occupant) occupantId = data.users[flat.occupant]._id;

    data.flats[flat.no] = await Flat.create({
      building: data.buildings.greenView._id,
      no: flat.no,
      floor: flat.floor,
      owner: data.users[flat.owner]._id,
      occupant: occupantId,
    });
  }
}

// everyone shares one database, so wiping it has to be asked for with --yes
function confirmSeed(argv, dbName) {
  if (!argv.includes('--yes')) {
    throw new Error(`Seeding wipes the "${dbName}" database. Run: npm run seed -- --yes`);
  }
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed: NODE_ENV is production');
    process.exit(1);
  }

  await connectDB();
  confirmSeed(process.argv, mongoose.connection.name);

  await Promise.all([
    User.deleteMany(),
    Building.deleteMany(),
    Flat.deleteMany(),
    Request.deleteMany(),
    Notification.deleteMany(),
    require('../modules/maintenancePost.model').deleteMany(),
    require('../modules/moveIn/moveInCheck.model').deleteMany(),
    require('../modules/inspections/inspection.model').deleteMany(),
    Counter.deleteMany(),
  ]);

  await seedBuildings();
  await seedPeople();
  await seedVendors();
  await seedFlats();

  // each member's seed file gets the common data
  // Member-1
  await require('./requests.seed')(data);
  // Member-3
  await require('./assets.seed')(data);
  await require('./parts.seed')(data);

  // Member-4
  await require('./quotes.seed')(data);
  await require('./costs.seed')(data);
  await require('./analytics.seed')(data);
  await require('./money.seed')(data);
  await require('./community.seed')(data);

  const userCount = Object.keys(data.users).length;
  const flatCount = Object.keys(data.flats).length;
  const requestCount = Object.keys(data.requests).length;
  console.log(`Seeded: 2 buildings, ${flatCount} flats, ${userCount} users, ${requestCount} requests`);
  console.log(`All accounts use the password: ${PASSWORD}`);
  await mongoose.disconnect();
}

// only when run as a script, so the tests can load this file without seeding
if (require.main === module) {
  seed().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { confirmSeed };
