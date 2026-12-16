// Member-3: sample assets for Green View Residence
const Asset = require('../modules/assets/asset.model');
const { Counter } = require('../shared/counter.model');

// a date some days before today; a negative number is in the future
function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(0, 0, 0, 0);
  return date;
}

// flat is a key of data.flats (null = common area), supplier a key of data.users
// request is the seeded request about this asset, if any
const assets = [
  { code: 'AST-0001', name: 'Passenger lift 1', type: 'Lift', flat: null, location: 'Main core, ground to 9th floor', model: 'KL-1000', installDate: '2021-03-10', warrantyEnd: '2026-03-10', supplier: 'lifttech', serviceIntervalDays: 90, lastServiceDate: daysAgo(96), status: 'Under Maintenance', request: 'FX-1046' },
  { code: 'AST-0002', name: 'Standby generator', type: 'Generator', flat: null, location: 'Basement, plant room', model: 'PG-250 kVA', installDate: '2022-06-15', warrantyEnd: '2027-06-15', supplier: 'volt', serviceIntervalDays: 60, lastServiceDate: daysAgo(48), status: 'Working', request: 'FX-1049' },
  // warranty ends in 3 weeks, so it shows "Expiring within 30 days"
  { code: 'AST-0003', name: 'Water pump', type: 'Pump', flat: null, location: 'Roof, beside the tank', model: 'WP-3HP', installDate: '2023-01-08', warrantyEnd: daysAgo(-21), supplier: 'pipefix', serviceIntervalDays: 120, lastServiceDate: daysAgo(130), status: 'Working' },
  { code: 'AST-0004', name: 'Fire alarm panel', type: 'Fire safety', flat: null, location: 'Lobby, beside the guard desk', model: 'FA-12 zone', installDate: '2021-03-10', warrantyEnd: '2024-03-10', supplier: 'volt', serviceIntervalDays: 180, lastServiceDate: daysAgo(207), status: 'Working' },
  { code: 'AST-0012', name: 'Bedroom AC', type: 'AC', flat: '5B', location: 'Master bedroom', model: 'Split 1.5 ton', installDate: '2024-04-02', warrantyEnd: '2027-04-02', supplier: 'coolair', serviceIntervalDays: 180, lastServiceDate: daysAgo(211), status: 'Needs Repair', request: 'FX-1047' },
  { code: 'AST-0013', name: 'Water heater', type: 'Water heater', flat: '5B', location: 'Common bathroom', model: 'Geyser 50 L', installDate: '2023-09-11', warrantyEnd: '2025-09-11', supplier: 'pipefix', serviceIntervalDays: 365, lastServiceDate: daysAgo(309), status: 'Working' },
  { code: 'AST-0014', name: 'Kitchen hood', type: 'Appliance', flat: '5B', location: 'Kitchen', model: 'Hood 90 cm', installDate: '2023-09-11', warrantyEnd: null, supplier: null, serviceIntervalDays: 365, lastServiceDate: daysAgo(352), status: 'Working' },
  { code: 'AST-0021', name: 'Living room AC', type: 'AC', flat: '6B', location: 'Living room', model: 'Split 2 ton', installDate: '2025-12-20', warrantyEnd: '2027-12-20', supplier: 'coolair', serviceIntervalDays: 180, lastServiceDate: daysAgo(172), status: 'Working', request: 'FX-1042' },
];

module.exports = async function seedAssets(data) {
  await Asset.deleteMany();
  data.assets = {};

  for (const item of assets) {
    const fields = {
      code: item.code,
      building: data.buildings.greenView._id,
      name: item.name,
      type: item.type,
      location: item.location,
      model: item.model,
      installDate: item.installDate,
      warrantyEnd: item.warrantyEnd,
      serviceIntervalDays: item.serviceIntervalDays,
      lastServiceDate: item.lastServiceDate,
      status: item.status,
    };
    if (item.flat) fields.flat = data.flats[item.flat]._id;
    if (item.supplier) fields.supplier = data.users[item.supplier]._id;

    const asset = await Asset.create(fields);
    data.assets[item.code] = asset;

    // link the seeded request, so the asset has repair history
    if (item.request) {
      const request = data.requests[item.request];
      request.asset = asset._id;
      await request.save();
    }
  }

  // the next new asset becomes AST-0022
  await Counter.create({ name: 'asset', seq: 21 });
  console.log(`Seeded: ${assets.length} assets`);
};
