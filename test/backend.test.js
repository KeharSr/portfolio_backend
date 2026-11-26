import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';

// Keep these checks independent of a running database and local credentials.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/portfolio_test';
process.env.JWT_SECRET = 'test-only-secret';
process.env.NEON_STORAGE_BUCKET = '';

const { default: app } = await import('../src/app.js');
const { default: BaseService } = await import('../src/services/base.service.js');
const { default: SlugService } = await import('../src/services/slug.service.js');
const { default: normaliseDateRange } = await import('../src/services/dateRange.js');
const { reorderSchema } = await import('../src/validators/common.js');
const { default: sectionItemService } = await import('../src/services/sectionItem.service.js');
const { default: sectionRepository } = await import('../src/repositories/section.repository.js');
const { default: sectionItemRepository } = await import('../src/repositories/sectionItem.repository.js');
const { default: settingsRepository } = await import('../src/repositories/siteSetting.repository.js');

test('HTTP routes, authentication and error responses remain compatible', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  }));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { success: true, status: 'ok' });

  const missing = await fetch(`${base}/missing`);
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).success, false);

  for (const route of ['skills', 'projects', 'sections', 'media', 'settings']) {
    const response = await fetch(`${base}/${route}`, {
      method: route === 'settings' ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' }, body: '{}',
    });
    assert.equal(response.status, 401);
  }

  const invalidLogin = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
  });
  assert.equal(invalidLogin.status, 400);
  const malformed = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  });
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).message, 'Malformed JSON body');
});

test('ES module barrels expose services and repositories', async () => {
  const services = await import('../src/services/index.js');
  const repositories = await import('../src/repositories/index.js');
  assert.equal(typeof services.projectService.getBySlug, 'function');
  assert.equal(typeof services.experienceService.prepareData, 'function');
  assert.equal(typeof repositories.userRepository.findByEmail, 'function');
});

test('filters preserve strings, parse boolean fields and protect public visibility', () => {
  const service = new BaseService({}, {
    filterableFields: ['category', 'isFeatured'], booleanFields: ['isFeatured'],
  });
  assert.deepEqual(service.buildWhere({ category: 'true', isFeatured: 'false', isVisible: false }), {
    category: 'true', isFeatured: false, isVisible: true,
  });
  assert.deepEqual(service.buildWhere({}, true), {});
  assert.throws(() => service.buildWhere({ isFeatured: 'yes' }), { statusCode: 400 });
  assert.throws(() => service.buildWhere({ category: ['a', 'b'] }), { statusCode: 400 });
});

test('shared slug rules handle collisions and preserve existing slugs on unrelated edits', async () => {
  const repository = {
    findBySlug: async (slug) => slug === 'my-project' ? { id: 'existing', slug } : null,
  };
  const service = new SlugService(repository, { name: 'Project' });
  assert.deepEqual(await service.prepareData({ title: 'My Project' }, null), {
    title: 'My Project', slug: 'my-project-2',
  });
  assert.deepEqual(await service.prepareData({ title: 'Renamed' }, { id: 'existing' }), { title: 'Renamed' });
  assert.deepEqual(await service.prepareData({ slug: 'my-project' }, { id: 'existing' }), { slug: 'my-project' });
});

test('slug lookups enforce visibility and pass relation includes through', async () => {
  const record = { id: 'hidden', isVisible: false };
  let received;
  const service = new SlugService({
    findBySlug: async (...args) => { received = args; return record; },
  }, { name: 'Section' });
  await assert.rejects(service.getBySlug('hidden'), { statusCode: 404 });
  assert.equal(await service.getBySlug('hidden', { includeHidden: true, include: { items: true } }), record);
  assert.deepEqual(received, ['hidden', { include: { items: true } }]);
});

test('date ranges validate partial updates and clear end dates for current records', () => {
  const existing = { startDate: new Date('2024-01-01'), endDate: new Date('2025-01-01') };
  assert.throws(() => normaliseDateRange({ startDate: new Date('2026-01-01') }, existing), { statusCode: 400 });
  assert.deepEqual(normaliseDateRange({ isCurrent: true }, existing), { isCurrent: true, endDate: null });
});

test('reorder validation rejects duplicate IDs', () => {
  const item = { id: 'a0417d07-e6e7-45bd-b4ac-47e2dd034832', order: 0 };
  assert.equal(reorderSchema.safeParse([item]).success, true);
  assert.equal(reorderSchema.safeParse([item, { ...item, order: 1 }]).success, false);
});

test('section reorder reads only requested IDs and rejects items from another section', async (t) => {
  t.mock.method(sectionRepository, 'findById', async () => ({ id: 'section', isVisible: true }));
  const find = t.mock.method(sectionItemRepository, 'findMany', async () => [{ id: 'one' }]);
  const reorder = t.mock.method(sectionItemRepository, 'reorder', async (items) => items);
  const items = [{ id: 'one', order: 0 }];
  assert.deepEqual(await sectionItemService.reorderInSection('section', items), items);
  assert.deepEqual(find.mock.calls[0].arguments[0], {
    where: { sectionId: 'section', id: { in: ['one'] } }, select: { id: true }, orderBy: [],
  });
  await assert.rejects(sectionItemService.reorderInSection('section', [{ id: 'other', order: 0 }]), { statusCode: 400 });
  assert.equal(reorder.mock.callCount(), 1);
});

test('bulk settings writes execute in a single transaction', async (t) => {
  t.mock.method(settingsRepository, 'upsertByKey', (key, data) => ({ key, ...data }));
  const prisma = settingsRepository.prisma;
  t.after(() => { settingsRepository.prisma = prisma; });
  settingsRepository.prisma = { $transaction: async (operations) => operations };
  const transaction = t.mock.method(settingsRepository.prisma, '$transaction');
  assert.deepEqual(await settingsRepository.bulkUpsert({ title: 'Portfolio', theme: 'dark' }), [
    { key: 'title', value: 'Portfolio' }, { key: 'theme', value: 'dark' },
  ]);
  assert.equal(transaction.mock.callCount(), 1);
});
