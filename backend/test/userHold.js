// A user on hold cannot sign in, and a session they already had stops working.
//
// Run: npm test (from backend/). No database: db.js is swapped for a stub.
const assert = require('assert');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';
const hash = bcrypt.hashSync('password123', 4);
let user;
require.cache[path.resolve(__dirname, '../src/db.js')] = {
  exports: { user: { findUnique: async () => user }, store: { findMany: async () => [] } },
};
const { authenticate, TOKEN_COOKIE } = require('../src/middleware/auth');
const authRouter = require('../src/routes/auth');
const login = authRouter.stack.find((l) => l.route?.path === '/login').route.stack[0].handle;

function fakeRes() {
  const res = { cookies: {}, cleared: [] };
  res.status = (c) => ((res.code = c), res);
  res.json = (b) => ((res.body = b), res);
  res.cookie = (k, v) => (res.cookies[k] = v);
  res.clearCookie = (k) => res.cleared.push(k);
  return res;
}

const base = { id: 7, email: 'a@b.c', name: 'A', role: 'SALES', passwordHash: hash, allStores: false, stores: [] };

const tests = {
  'a held user with the right password is refused, with no cookie': async () => {
    user = { ...base, onHold: true };
    const res = fakeRes();
    await login({ body: { email: 'a@b.c', password: 'password123' } }, res);
    assert.strictEqual(res.code, 403);
    assert.match(res.body.error, /on hold/);
    assert.deepStrictEqual(res.cookies, {});
  },
  'a held user with a wrong password gets the usual answer, not "on hold"': async () => {
    user = { ...base, onHold: true };
    const res = fakeRes();
    await login({ body: { email: 'a@b.c', password: 'nope-nope' } }, res);
    assert.strictEqual(res.code, 401);
    assert.doesNotMatch(res.body.error, /on hold/);
  },
  'an active user still signs in': async () => {
    user = { ...base, onHold: false };
    const res = fakeRes();
    await login({ body: { email: 'a@b.c', password: 'password123' } }, res);
    assert.ok(res.cookies[TOKEN_COOKIE]);
  },
  'a session opened before the hold stops working': async () => {
    const token = jwt.sign({ id: 7 }, process.env.JWT_SECRET);
    user = { ...base, onHold: true };
    const res = fakeRes();
    let passed = false;
    await authenticate({ cookies: { [TOKEN_COOKIE]: token } }, res, () => (passed = true));
    assert.strictEqual(passed, false);
    assert.strictEqual(res.code, 401);
    assert.deepStrictEqual(res.cleared, [TOKEN_COOKIE]);

    user = { ...base, onHold: false };
    await authenticate({ cookies: { [TOKEN_COOKIE]: token } }, fakeRes(), () => (passed = true));
    assert.strictEqual(passed, true);
  },
};

(async () => {
  for (const [name, fn] of Object.entries(tests)) {
    await fn();
    console.log(`ok - ${name}`);
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
