import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { createNeonStorage } from '../src/storage/neon.client.js';

const config = {
  bucket: 'portfolio-assets', endpoint: 'https://branch.storage.example.com/',
  region: 'us-east-2', accessKeyId: 'test-token-id', secretAccessKey: 'test-secret',
};

test('Neon uploads preserve bytes, detected MIME, cache headers and bucket/key', async () => {
  const commands = [];
  const storage = createNeonStorage(config, { send: async (command) => { commands.push(command); } });
  const body = Buffer.from('%PDF-1.7');
  await storage.save('documents/resume.pdf', body, { contentType: 'application/pdf' });
  await storage.remove('documents/resume.pdf');
  assert.ok(commands[0] instanceof PutObjectCommand);
  assert.deepEqual(commands[0].input, {
    Bucket: 'portfolio-assets', Key: 'documents/resume.pdf', Body: body,
    ContentType: 'application/pdf', CacheControl: 'public, max-age=31536000, immutable',
  });
  assert.equal(commands[0].input.ACL, undefined);
  assert.ok(commands[1] instanceof DeleteObjectCommand);
  assert.deepEqual(commands[1].input, { Bucket: 'portfolio-assets', Key: 'documents/resume.pdf' });
});

test('Neon produces permanent, escaped public URLs and supports a CDN bucket root', () => {
  const storage = createNeonStorage(config, {});
  assert.equal(storage.publicPath('avatars/my photo#1.png'), 'https://branch.storage.example.com/portfolio-assets/avatars/my%20photo%231.png');
  const cdn = createNeonStorage({ ...config, publicUrl: 'https://cdn.example.com/assets/' }, {});
  assert.equal(cdn.publicPath('avatars/me.png'), 'https://cdn.example.com/assets/avatars/me.png');
});

test('Neon refuses incomplete credentials and invalid public endpoints', () => {
  for (const field of ['bucket', 'endpoint', 'region', 'accessKeyId', 'secretAccessKey']) {
    assert.throws(() => createNeonStorage({ ...config, [field]: '' }, {}), /Missing required Neon storage/);
  }
  for (const endpoint of ['postgresql://user:secret@host/db', 'http://host', 'https://user:secret@host', 'https://host?secret=abc']) {
    assert.throws(() => createNeonStorage({ ...config, endpoint }, {}), /HTTPS/);
  }
  assert.throws(() => createNeonStorage({ ...config, bucket: '../other' }, {}), /bucket name/);
});

test('Neon refuses unsafe keys before sending a storage request', async () => {
  const storage = createNeonStorage(config, { send: () => assert.fail('Must not contact storage') });
  for (const key of ['', '/avatars/a.png', '../a.png', 'avatars/../a.png', 'avatars\\a.png', 'avatars//a.png', 'a\0b']) {
    assert.throws(() => storage.publicPath(key), /Invalid storage key/);
    await assert.rejects(storage.save(key, Buffer.from('x')), /Invalid storage key/);
    await assert.rejects(storage.remove(key), /Invalid storage key/);
  }
});

test('Neon propagates failed uploads/deletes for existing service error handling', async () => {
  const failure = new Error('Storage unavailable');
  const storage = createNeonStorage(config, { send: async () => { throw failure; } });
  await assert.rejects(storage.save('avatars/a.png', Buffer.from('x')), (error) => error === failure);
  await assert.rejects(storage.remove('avatars/a.png'), (error) => error === failure);
});

test('storage selection uses Neon when configured and local disk otherwise; bad Neon configuration fails fast', () => {
  const env = {
    ...process.env, DATABASE_URL: 'postgresql://test:test@localhost/test', JWT_SECRET: 'test-only',
    NEON_STORAGE_BUCKET: 'portfolio-assets', AWS_ENDPOINT_URL_S3: config.endpoint,
    AWS_REGION: config.region, AWS_ACCESS_KEY_ID: config.accessKeyId,
    AWS_SECRET_ACCESS_KEY: config.secretAccessKey, NEON_STORAGE_PUBLIC_URL: '',
  };
  const script = "const { default: storage } = await import('./src/storage/index.js'); console.log(storage.publicPath('avatars/test.png'));";
  const cwd = new URL('../', import.meta.url);
  const selected = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd, env, encoding: 'utf8' });
  assert.equal(selected.status, 0, selected.stderr);
  assert.equal(selected.stdout.trim(), 'https://branch.storage.example.com/portfolio-assets/avatars/test.png');
  const local = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd, env: { ...env, NEON_STORAGE_BUCKET: '' }, encoding: 'utf8',
  });
  assert.equal(local.status, 0, local.stderr);
  assert.equal(local.stdout.trim(), '/uploads/avatars/test.png');
  const missing = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd, env: { ...env, AWS_SECRET_ACCESS_KEY: '' }, encoding: 'utf8',
  });
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /Missing required Neon storage environment variable: AWS_SECRET_ACCESS_KEY/);
});
