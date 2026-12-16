// Fills the database with test data:  npm run seed
// WARNING: deletes existing users, properties, units and requests first.
require('dotenv').config();
const mongoose = require('mongoose');

const connectDB = require('../config/db');
const User = require('../modules/auth/user.model');
const Property = require('../modules/properties/property.model');
const Unit = require('../modules/properties/unit.model');
const Request = require('../modules/requests/request.model');
const { Counter } = require('../shared/counter.model');

const PASSWORD = 'Pass@1234';

const properties = [
  { name: 'Lakeview Heights', area: 'Gulshan', address: 'House 12, Road 55, Gulshan 2, Dhaka 1212', location: { lat: 23.7925, lng: 90.4078 } },
  { name: 'Banani Park Residence', area: 'Banani', address: 'House 34, Road 11, Banani, Dhaka 1213', location: { lat: 23.7937, lng: 90.4066 } },
  { name: 'Dhanmondi Lake Tower', area: 'Dhanmondi', address: 'House 7, Road 8/A, Dhanmondi, Dhaka 1209', location: { lat: 23.7461, lng: 90.3742 } },
  { name: 'Uttara Garden View', area: 'Uttara', address: 'House 21, Road 14, Sector 7, Uttara, Dhaka 1230', location: { lat: 23.8759, lng: 90.3795 } },
  { name: 'Mirpur Green Homes', area: 'Mirpur', address: 'House 5, Road 3, Block C, Mirpur 10, Dhaka 1216', location: { lat: 23.8069, lng: 90.3687 } },
  { name: 'Bashundhara Sky Villa', area: 'Bashundhara', address: 'Plot 88, Block D, Bashundhara R/A, Dhaka 1229', location: { lat: 23.8193, lng: 90.4526 } },
];

const staff = [
  { name: 'System Admin', email: 'admin@fixflow.test', role: 'admin' },
  { name: 'Farhana Rahman', email: 'manager@fixflow.test', role: 'manager' },
  { name: 'Tanvir Ahmed', email: 'manager2@fixflow.test', role: 'manager' },
  { name: 'Rafiq Mia', email: 'tech.plumbing@fixflow.test', role: 'technician', skills: ['plumbing'] },
  { name: 'Sohel Rana', email: 'tech.electric@fixflow.test', role: 'technician', skills: ['electrical', 'appliance'] },
  { name: 'Jamal Uddin', email: 'tech.hvac@fixflow.test', role: 'technician', skills: ['hvac', 'appliance'] },
  { name: 'Kabir Hossain', email: 'tech.structural@fixflow.test', role: 'technician', skills: ['structural', 'plumbing'] },
  { name: 'Milon Sheikh', email: 'tech.general@fixflow.test', role: 'technician', skills: ['electrical', 'plumbing'], isAvailable: false },
];

const residentNames = ['Nusrat Jahan', 'Imran Khan', 'Sadia Islam', 'Arif Chowdhury', 'Mehnaz Akter', 'Rakib Hasan', 'Tasnim Sultana', 'Shafiq Alam'];

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed: NODE_ENV is production');
    process.exit(1);
  }

  await connectDB();
  // Requests point at users and units, so they are wiped too (and the FX- counter
  // restarts, so the first new request is FX-1001 again)
  await Promise.all([
    User.deleteMany(),
    Property.deleteMany(),
    Unit.deleteMany(),
    Request.deleteMany(),
    Counter.deleteMany(),
  ]);

  // Properties, each with 3 floors x 2 flats: A-1, B-1, A-2, B-2, A-3, B-3
  const createdProperties = await Property.insertMany(properties);
  const unitDocs = [];
  for (const property of createdProperties) {
    for (let floor = 1; floor <= 3; floor++) {
      for (const side of ['A', 'B']) {
        unitDocs.push({ property: property._id, unitNo: `${side}-${floor}`, floor });
      }
    }
  }
  const createdUnits = await Unit.insertMany(unitDocs);

  // User.create (not insertMany) so the password gets hashed by the model
  for (const person of staff) {
    await User.create({ ...person, password: PASSWORD, phone: '01700000000' });
  }

  // 8 residents spread over the first units of different buildings
  for (let i = 0; i < residentNames.length; i++) {
    const unit = createdUnits[(i * 5) % createdUnits.length];
    await User.create({
      name: residentNames[i],
      email: `resident${i + 1}@fixflow.test`,
      password: PASSWORD,
      phone: `0171000000${i + 1}`,
      role: 'resident',
      unit: unit._id,
    });
  }

  // Each member adds their own seed function here, for example:
  // await require('./requests.seed')();

  console.log(`Seeded: ${createdProperties.length} properties, ${createdUnits.length} units, ${staff.length + residentNames.length} users`);
  console.log(`All test accounts use the password: ${PASSWORD}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
