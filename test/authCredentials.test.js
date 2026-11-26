import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/portfolio_test';
process.env.JWT_SECRET = 'test-only-secret';

const { default: authService } = await import('../src/services/auth.service.js');
const { default: userRepository } = await import('../src/repositories/user.repository.js');
const { requireAuth, optionalAuth } = await import('../src/middlewares/auth.js');

test('credential changes and deleted accounts revoke previously issued tokens', async (t) => {
  const original = { id: 'admin-id', email: 'old@example.com', password: 'old-password-hash' };
  let stored = { ...original };
  t.mock.method(userRepository, 'findById', async () => stored);
  const oldToken = authService.signToken(original);

  async function authenticate(token, middleware = requireAuth) {
    const req = { headers: { authorization: `Bearer ${token}` } };
    let error;
    await middleware(req, {}, (err) => { error = err; });
    return { req, error };
  }

  assert.deepEqual((await authenticate(oldToken)).req.user, { id: original.id, email: original.email });
  stored = { ...original, email: 'new@example.com' };
  assert.equal((await authenticate(oldToken)).error.statusCode, 401);
  stored = { ...original, password: 'new-password-hash' };
  assert.equal((await authenticate(oldToken)).error.statusCode, 401);
  const publicRequest = await authenticate(oldToken, optionalAuth);
  assert.equal(publicRequest.error, undefined);
  assert.equal(publicRequest.req.user, undefined);

  const newToken = authService.signToken(stored);
  assert.equal((await authenticate(newToken)).error, undefined);
  stored = null;
  assert.equal((await authenticate(newToken)).error.statusCode, 401);
});

test('tokens issued before credential versioning require a fresh login', async (t) => {
  const user = { id: 'admin-id', email: 'old@example.com', password: 'password-hash' };
  t.mock.method(userRepository, 'findById', async () => user);
  const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET);
  let error;
  await requireAuth({ headers: { authorization: `Bearer ${token}` } }, {}, (err) => { error = err; });
  assert.equal(error.statusCode, 401);
});
