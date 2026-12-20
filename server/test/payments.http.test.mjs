process.env.PAYMENT_PROVIDER = 'mock';
process.env.RAZORPAY_MODE = 'test';
process.env.RAZORPAY_LIVE_PAYMENTS_ENABLED = 'false';
process.env.RAZORPAY_KEY_SECRET = 'test_key_secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';
process.env.RAZORPAY_CURRENCY = 'USD';
process.env.JWT_SECRET = 'test_jwt_secret_at_least_32_characters_long';

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const { app } = await import('../src/server.js');
const { User } = await import('../src/models/User.js');
const { Subscription } = await import('../src/models/Subscription.js');
const { Payment } = await import('../src/models/Payment.js');
const { WebhookEvent } = await import('../src/models/WebhookEvent.js');

let mongo;
let customer;
let otherCustomer;
let admin;
let customerToken;
let otherToken;
let adminToken;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  customer = await User.create({ name: 'Customer', email: 'customer@example.com', password: 'Password123!', role: 'treasury_manager', isActive: true });
  otherCustomer = await User.create({ name: 'Other', email: 'other@example.com', password: 'Password123!', role: 'treasury_manager', isActive: true });
  admin = await User.create({ name: 'Admin', email: 'admin@example.com', password: 'Password123!', role: 'admin', isActive: true });
  customerToken = jwt.sign({ id: customer._id.toString(), ver: 0 }, process.env.JWT_SECRET);
  otherToken = jwt.sign({ id: otherCustomer._id.toString(), ver: 0 }, process.env.JWT_SECRET);
  adminToken = jwt.sign({ id: admin._id.toString(), ver: 0 }, process.env.JWT_SECRET);
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('payment endpoints require authentication', async () => {
  await request(app).get('/api/payments/history').expect(401);
  await request(app).post('/api/payments/razorpay/subscription/create').send({ planId: 'growth' }).expect(401);
});

test('mock subscription creation and callback lifecycle', async () => {
  const created = await request(app)
    .post('/api/payments/razorpay/subscription/create')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ planId: 'growth' })
    .expect(201);
  assert.equal(created.body.provider, 'mock');
  assert.equal(created.body.amountMinor, 1900);
  assert.ok(created.body.subscriptionId);
  assert.ok(created.body.paymentId);

  await request(app)
    .post('/api/payments/razorpay/verify')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ paymentId: created.body.paymentId, subscriptionId: created.body.subscriptionId, signature: created.body.checkoutSignature, outcome: 'success' })
    .expect(200);

  const duplicate = await request(app)
    .post('/api/payments/razorpay/verify')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ paymentId: created.body.paymentId, subscriptionId: created.body.subscriptionId, signature: created.body.checkoutSignature, outcome: 'success' })
    .expect(200);
  assert.equal(duplicate.body.duplicate, true);

  const status = await request(app).get('/api/payments/subscription/status').set('Authorization', `Bearer ${customerToken}`).expect(200);
  assert.equal(status.body.subscription.planId, 'growth');
  assert.equal(status.body.subscription.status, 'active');
});

test('failed callback and invalid signature do not activate paid access', async () => {
  const created = await request(app).post('/api/payments/razorpay/subscription/create').set('Authorization', `Bearer ${customerToken}`).send({ planId: 'business' }).expect(201);
  await request(app)
    .post('/api/payments/razorpay/verify')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ paymentId: created.body.paymentId, subscriptionId: created.body.subscriptionId, signature: 'invalid', outcome: 'success' })
    .expect(400);

  await request(app)
    .post('/api/payments/razorpay/verify')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({ paymentId: created.body.paymentId, subscriptionId: created.body.subscriptionId, signature: created.body.checkoutSignature, outcome: 'failed' })
    .expect(200);
  const status = await request(app).get('/api/payments/subscription/status').set('Authorization', `Bearer ${customerToken}`).expect(200);
  assert.notEqual(status.body.subscription.status, 'active');
});

test('subscription ownership prevents another customer from reading or cancelling', async () => {
  const history = await request(app).get('/api/payments/history').set('Authorization', `Bearer ${otherToken}`).expect(200);
  assert.deepEqual(history.body.payments, []);
  await request(app).post('/api/payments/subscription/cancel').set('Authorization', `Bearer ${otherToken}`).send({}).expect(404);
});

test('admin payment overview is admin-only', async () => {
  await request(app).get('/api/payments/admin/overview').set('Authorization', `Bearer ${customerToken}`).expect(403);
  await request(app).get('/api/payments/admin/overview').set('Authorization', `Bearer ${adminToken}`).expect(200);
});

test('mock cancellation updates owned subscription', async () => {
  const created = await request(app).post('/api/payments/razorpay/subscription/create').set('Authorization', `Bearer ${customerToken}`).send({ planId: 'growth' }).expect(201);
  await request(app).post('/api/payments/razorpay/verify').set('Authorization', `Bearer ${customerToken}`).send({ paymentId: created.body.paymentId, subscriptionId: created.body.subscriptionId, signature: created.body.checkoutSignature, outcome: 'success' }).expect(200);
  await request(app).post('/api/payments/subscription/cancel').set('Authorization', `Bearer ${customerToken}`).send({ cancelAtCycleEnd: true }).expect(200);
  const subscription = await Subscription.findOne({ providerSubscriptionId: created.body.subscriptionId });
  assert.equal(subscription.status, 'cancelled');
  assert.equal(subscription.cancelAtCycleEnd, true);
});

test('reconciliation is unavailable safely in mock provider mode', async () => {
  await request(app).post('/api/payments/reconcile').set('Authorization', `Bearer ${customerToken}`).expect(400);
});

const webhookSignature = (rawBody) => crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');

test('webhook accepts valid signature, rejects invalid and malformed payloads', async () => {
  const subscription = await Subscription.create({ userId: customer._id, planId: 'growth', provider: 'razorpay', providerSubscriptionId: 'sub_http_test', amountMinor: 1900, status: 'pending' });
  const payload = { event_id: 'evt_http_valid', event: 'subscription.activated', created_at: 1700000000, payload: { subscription: { entity: { id: subscription.providerSubscriptionId, status: 'active', notes: { app_user_id: String(customer._id) } } } } };
  const raw = Buffer.from(JSON.stringify(payload));
  await request(app).post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', webhookSignature(raw)).send(raw.toString()).expect(200);
  await request(app).post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', 'invalid').send(raw).expect(400);

  const malformed = Buffer.from('{');
  await request(app).post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', webhookSignature(malformed)).send(malformed.toString()).expect(400);
});

test('duplicate and concurrent webhook deliveries are idempotent', async () => {
  const payload = { event_id: 'evt_http_duplicate', event: 'subscription.updated', created_at: 1700000001, payload: { subscription: { entity: { id: 'sub_http_test', status: 'active', notes: { app_user_id: String(customer._id) } } } } };
  const raw = Buffer.from(JSON.stringify(payload));
  const signature = webhookSignature(raw);
  await Promise.all([
    request(app).post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', signature).send(raw.toString()),
    request(app).post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', signature).send(raw.toString()),
  ]);
  assert.equal(await WebhookEvent.countDocuments({ eventId: 'evt_http_duplicate' }), 1);
});

test('unsupported webhook event is durably acknowledged', async () => {
  const payload = { event_id: 'evt_http_unsupported', event: 'subscription.unknown', created_at: 1700000002, payload: {} };
  const raw = Buffer.from(JSON.stringify(payload));
  await request(app).post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', webhookSignature(raw)).send(raw.toString()).expect(200);
  const event = await WebhookEvent.findOne({ eventId: 'evt_http_unsupported' });
  assert.equal(event.status, 'processed');
});

test('payment records remain unique for duplicate provider payment IDs', async () => {
  const subscription = await Subscription.findOne({ providerSubscriptionId: 'sub_http_test' });
  await Payment.create({ userId: customer._id, subscriptionId: subscription._id, provider: 'razorpay', providerPaymentId: 'pay_unique_http', amountMinor: 1900, currency: 'USD' });
  await assert.rejects(() => Payment.create({ userId: customer._id, subscriptionId: subscription._id, provider: 'razorpay', providerPaymentId: 'pay_unique_http', amountMinor: 1900, currency: 'USD' }), (error) => error.code === 11000);
});

test('failed webhook can be retried after the local payment record is recovered', async () => {
  const { setRazorpayClientFactory } = await import('../src/controllers/payments.controller.js');
  setRazorpayClientFactory(() => ({ refunds: { fetch: async (id) => ({ id, payment_id: 'pay_refund_retry' }) } }));
  const subscription = await Subscription.findOne({ providerSubscriptionId: 'sub_http_test' });
  const payload = { event_id: 'evt_refund_retry', event: 'refund.processed', created_at: 1700000003, payload: { refund: { entity: { id: 'rfnd_retry', payment_id: 'pay_refund_retry' } } } };
  const raw = Buffer.from(JSON.stringify(payload));
  const signature = webhookSignature(raw);
  await request(app).post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', signature).send(raw.toString()).expect(409);
  await Payment.create({ userId: customer._id, subscriptionId: subscription._id, provider: 'razorpay', providerPaymentId: 'pay_refund_retry', amountMinor: 1900, currency: 'USD' });
  await request(app).post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('x-razorpay-signature', signature).send(raw.toString()).expect(200);
  const payment = await Payment.findOne({ providerPaymentId: 'pay_refund_retry' });
  assert.equal(payment.status, 'refunded');
});
