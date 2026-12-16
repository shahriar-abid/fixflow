const { test } = require('node:test');
const assert = require('node:assert/strict');

const { confirmSeed } = require('../seed/seed');

test('confirmSeed throws without --yes and names the database', () => {
  assert.throws(() => confirmSeed(['node', 'seed.js'], 'fixflow'), {
    message: 'Seeding wipes the "fixflow" database. Run: npm run seed -- --yes',
  });
});

test('confirmSeed passes with --yes', () => {
  assert.doesNotThrow(() => confirmSeed(['node', 'seed.js', '--yes'], 'fixflow'));
});
