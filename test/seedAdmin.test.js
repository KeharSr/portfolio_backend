import assert from 'node:assert/strict';
import { test } from 'node:test';
import bcrypt from 'bcryptjs';
import { seedAdmin } from '../prisma/seedAdmin.js';

test('seed creates missing admins and updates passwords for the same email', async () => {
  let query;
  const prisma = { user: { upsert: async (args) => { query = args; return args.create; } } };
  const result = await seedAdmin(prisma, { email: ' Admin@Example.com ', password: 'new-password-123' });
  assert.deepEqual(query.where, { email: 'admin@example.com' });
  assert.equal(query.create.name, 'Admin');
  assert.equal(query.update.email, 'admin@example.com');
  assert.equal(query.update.password, query.create.password);
  assert.notEqual(query.update.password, 'new-password-123');
  assert.equal(await bcrypt.compare('new-password-123', result.password), true);
});

test('seed renames the explicitly selected admin by ID and hashes the new password', async () => {
  let update;
  const prisma = { user: {
    findUnique: async (args) => {
      return args.where.email === 'old@example.com' ? { id: 'existing-admin', name: 'My Name' } : null;
    },
    update: async (args) => { update = args; return args.data; },
  } };
  prisma.$transaction = async (callback) => callback(prisma);
  await seedAdmin(prisma, {
    previousEmail: ' Old@Example.com ', email: 'new@example.com', password: 'replacement-password',
  });
  assert.deepEqual(update.where, { id: 'existing-admin' });
  assert.equal(update.data.email, 'new@example.com');
  assert.equal(Object.hasOwn(update.data, 'name'), false);
  assert.equal(await bcrypt.compare('replacement-password', update.data.password), true);
});

test('seed rejects a missing previous admin without creating another account', async () => {
  const prisma = { user: { findUnique: async () => null } };
  prisma.$transaction = async (callback) => callback(prisma);
  await assert.rejects(seedAdmin(prisma, {
    previousEmail: 'missing@example.com', email: 'new@example.com', password: 'new-password',
  }), /ADMIN_PREVIOUS_EMAIL was not found/);
});

test('seed replaces the conflicting account and updates the original admin in one transaction', async () => {
  const calls = [];
  const tx = { user: {
    findUnique: async ({ where }) => ({ id: where.email === 'old@example.com' ? 'original' : 'duplicate' }),
    delete: async (query) => { calls.push(['delete', query.where.id]); },
    update: async (query) => { calls.push(['update', query.where.id]); return { id: query.where.id, ...query.data }; },
  } };
  let transactions = 0;
  const prisma = { $transaction: async (callback) => { transactions += 1; return callback(tx); } };
  const admin = await seedAdmin(prisma, {
    previousEmail: 'old@example.com', email: 'new@example.com', password: 'replacement-password',
  });
  assert.deepEqual(calls, [['delete', 'duplicate'], ['update', 'original']]);
  assert.equal(transactions, 1);
  assert.equal(admin.email, 'new@example.com');
  assert.equal(await bcrypt.compare('replacement-password', admin.password), true);
  assert.equal(await bcrypt.compare('previous-password', admin.password), false);
});

test('seed requires explicit credentials before accessing the database', async () => {
  await assert.rejects(seedAdmin({}, { email: 'admin@example.com' }), /Set ADMIN_EMAIL and ADMIN_PASSWORD/);
  await assert.rejects(seedAdmin({}, { password: 'new-password' }), /Set ADMIN_EMAIL and ADMIN_PASSWORD/);
});
