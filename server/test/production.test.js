const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

process.env.NODE_ENV = 'production';
const app = require('../app');

const distFolder = path.join(__dirname, '../../client/dist');
const indexFile = path.join(distFolder, 'index.html');

let server;
let address;
let madeIndex = false;
let madeFolder = false;

before(async () => {
  // use the real build if there is one, otherwise a small stand-in page
  if (!fs.existsSync(indexFile)) {
    madeFolder = !fs.existsSync(distFolder);
    fs.mkdirSync(distFolder, { recursive: true });
    fs.writeFileSync(indexFile, '<div id="root"></div>');
    madeIndex = true;
  }
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  address = `http://localhost:${server.address().port}`;
});

after(() => {
  server.close();
  if (madeIndex) fs.rmSync(indexFile);
  if (madeFolder) fs.rmdirSync(distFolder);
});

test('deep link returns the React page', async () => {
  const res = await fetch(`${address}/manager/requests/abc`);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<div id="root">/);
});

test('unknown API URL stays JSON 404', async () => {
  const res = await fetch(`${address}/api/nope`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).success, false);
});

test('health still works', async () => {
  const res = await fetch(`${address}/api/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).success, true);
});
