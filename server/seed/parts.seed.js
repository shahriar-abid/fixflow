const Part = require('../modules/parts/part.model');
const { createPart } = require('../modules/parts/part.service');

// name, category, vendor, opening stock, low-stock threshold, location, unit cost
const parts = [
  ['AC Filter', 'Air Conditioning', 'Samsung', 25, 10, 'Floor 2A', 350],
  ['LED Bulb', 'Lighting', 'Philips', 60, 20, 'Floor 3B', 120],
  ['Tap Washer', 'Plumbing', 'Local Supply', 80, 30, 'Floor 1A', 15],
  ['Door Handle', 'Hardware', 'Hafele', 40, 15, 'Floor 2B', 220],
  ['Paint', 'Painting', 'Asian Paints', 3, 5, 'Floor 3A', 450],
  ['Switch Board', 'Electrical', 'Schneider', 30, 10, 'Floor 1B', 180],
  ['Wall Plug', 'Electrical', 'Anchor', 120, 40, 'Floor 2A', 25],
  ['Cleaning Detergent', 'Cleaning', 'Unilever', 50, 20, 'Store Room', 90],
  ['Light Holder', 'Electrical', 'Philips', 45, 15, 'Floor 3B', 70],
  ['Extension Cord', 'Electrical', 'Belkin', 0, 10, 'Floor 1A', 250],
  ['Toilet Paper', 'Hygiene', 'Kimberly-Clark', 100, 50, 'Floor 2B', 60],
  ['Garbage Bag', 'Cleaning', 'Continental', 80, 30, 'Store Room', 40],
  ['Hand Sanitizer', 'Hygiene', 'Dettol', 70, 30, 'Floor 3A', 110],
  ['Fuse', 'Electrical', 'Hager', 40, 15, 'Floor 1B', 35],
  ['Basin Cleaner', 'Cleaning', 'Harpic', 8, 10, 'Store Room', 95],
  ['Ceiling Fan Capacitor', 'Electrical', 'Havells', 22, 10, 'Floor 1A', 85],
  ['PVC Pipe (1 inch)', 'Plumbing', 'RFL', 35, 15, 'Store Room', 180],
  ['Shower Head', 'Plumbing', 'Grohe', 4, 6, 'Floor 2A', 1250],
  ['Door Lock', 'Hardware', 'Godrej', 18, 8, 'Floor 3B', 950],
  ['Hinge Set', 'Hardware', 'Hafele', 60, 20, 'Floor 1B', 65],
  ['AC Gas Refill', 'Air Conditioning', 'Daikin', 6, 8, 'Store Room', 2800],
  ['AC Remote', 'Air Conditioning', 'Samsung', 12, 5, 'Floor 2B', 650],
  ['Wall Putty', 'Painting', 'Berger', 15, 10, 'Floor 3A', 520],
  ['Paint Brush', 'Painting', 'Asian Paints', 40, 15, 'Store Room', 75],
  ['Tube Light', 'Lighting', 'Osram', 55, 20, 'Floor 1A', 210],
  ['Emergency Light', 'Lighting', 'Super Star', 0, 4, 'Floor 2A', 1450],
  ['Floor Cleaner', 'Cleaning', 'Lizol', 45, 20, 'Store Room', 160],
  ['Mop Head', 'Cleaning', 'Scotch-Brite', 25, 10, 'Store Room', 140],
  ['Water Valve', 'Plumbing', 'RFL', 30, 10, 'Floor 1B', 240],
  ['Flush Valve', 'Plumbing', 'Jaquar', 9, 10, 'Floor 2B', 780],
  ['Circuit Breaker', 'Electrical', 'Schneider', 20, 8, 'Floor 3B', 640],
  ['Copper Wire (90m)', 'Electrical', 'BRB Cable', 14, 6, 'Store Room', 3200],
  ['Smoke Detector Battery', 'Safety', 'Duracell', 48, 20, 'Floor 1A', 120],
  ['Fire Extinguisher Refill', 'Safety', 'Ceasefire', 5, 6, 'Floor 2A', 1800],
  ['First Aid Kit', 'Safety', 'Square', 10, 5, 'Floor 3A', 900],
  ['Liquid Soap', 'Hygiene', 'Lifebuoy', 65, 25, 'Store Room', 85],
  ['Air Freshener', 'Hygiene', 'Odonil', 0, 15, 'Floor 2B', 130],
  ['Silicone Sealant', 'Hardware', 'Pidilite', 28, 10, 'Store Room', 260],
  ['Screw Set', 'Hardware', 'Stanley', 90, 30, 'Floor 1B', 45],
  ['Window Glass Panel', 'Hardware', 'PHP Glass', 6, 4, 'Store Room', 1600],
  ['Water Filter Cartridge', 'Plumbing', 'Pureit', 7, 8, 'Floor 3B', 1100],
  ['LED Panel Light', 'Lighting', 'Philips', 26, 10, 'Floor 3A', 780],
  ['Doorbell', 'Electrical', 'Anchor', 16, 6, 'Floor 1A', 320],
  ['Thermostat', 'Air Conditioning', 'Honeywell', 9, 4, 'Floor 2A', 2400],
  ['Drain Cleaner', 'Cleaning', 'Harpic', 33, 12, 'Store Room', 150],
];

module.exports = async function seedParts(data) {
  await Part.deleteMany();
  for (const [name, category, vendor, stock, minStock, location, unitCost] of parts) {
    await createPart(data.users.farhana, { name, category, vendor, stock, minStock, location, unitCost });
  }
  console.log(`Seeded: ${parts.length} parts`);
};
