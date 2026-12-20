process.env.PAYMENT_PROVIDER = 'mock';
process.env.RAZORPAY_MODE = 'test';
process.env.RAZORPAY_LIVE_PAYMENTS_ENABLED = 'false';
process.env.JWT_SECRET = 'handoff_test_jwt_secret_at_least_32_characters';

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const { app } = await import('../src/server.js');
const { User } = await import('../src/models/User.js');
const { AuthHandoff } = await import('../src/models/AuthHandoff.js');

let mongo;
let user;
let other;
let token;
let otherToken;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  user = await User.create({ name: 'Handoff User', email: 'handoff@example.com', password: 'Password123!', companyName: 'Test', emailVerified: true });
  other = await User.create({ name: 'Other User', email: 'other-handoff@example.com', password: 'Password123!', companyName: 'Test', emailVerified: true });
  token = jwt.sign({ id: user._id, ver: user.authVersion ?? 0 }, process.env.JWT_SECRET);
  otherToken = jwt.sign({ id: other._id, ver: other.authVersion ?? 0 }, process.env.JWT_SECRET);
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('handoff creation requires authentication', async () => {
  const response = await request(app).post('/api/auth/checkout-handoff').send({ returnTo: '/pricing' });
  assert.equal(response.status, 401);
});

test('handoff creation and exchange is account-bound and replay-safe', async () => {
  const created = await request(app).post('/api/auth/checkout-handoff')
    .set('Authorization', `Bearer ${token}`)
    .send({ returnTo: '/pricing' });
  assert.equal(created.status, 201);
  assert.ok(created.body.code);

  const exchanged = await request(app).post('/api/auth/checkout-handoff/exchange')
    .set('Origin', 'https://crossborderfx.cv')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ code: created.body.code });
  assert.equal(exchanged.status, 200);
  assert.equal(exchanged.body.returnTo, '/pricing');
  assert.ok(exchanged.headers['set-cookie']?.some((cookie) => cookie.startsWith('cfx_web_session=')));

  const replay = await request(app).post('/api/auth/checkout-handoff/exchange')
    .set('Origin', 'https://crossborderfx.cv')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ code: created.body.code });
  assert.equal(replay.status, 400);
});

test('expired handoff is rejected', async () => {
  const created = await request(app).post('/api/auth/checkout-handoff')
    .set('Authorization', `Bearer ${token}`)
    .send({ returnTo: '/pricing' });
  await AuthHandoff.updateOne({ codeHash: crypto.createHash('sha256').update(created.body.code).digest('hex') }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  const exchanged = await request(app).post('/api/auth/checkout-handoff/exchange')
    .set('Origin', 'https://crossborderfx.cv')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ code: created.body.code });
  assert.equal(exchanged.status, 400);
});

test('cookie auth works and Bearer auth remains functional', async () => {
  const created = await request(app).post('/api/auth/checkout-handoff')
    .set('Authorization', `Bearer ${otherToken}`)
    .send({ returnTo: '/pricing' });
  const exchanged = await request(app).post('/api/auth/checkout-handoff/exchange')
    .set('Origin', 'https://crossborderfx.cv')
    .set('X-Requested-With', 'XMLHttpRequest')
    .send({ code: created.body.code });
  const cookie = exchanged.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(cookie);
  const cookieMe = await request(app).get('/api/auth/me')
    .set('Cookie', cookie)
    .set('Origin', 'https://crossborderfx.cv');
  assert.equal(cookieMe.status, 200);
  assert.equal(String(cookieMe.body.data.user._id || cookieMe.body.data.user.id), String(other._id));

  const bearerMe = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
  assert.equal(bearerMe.status, 200);
});
