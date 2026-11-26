import { createHash } from 'node:crypto';

// Bind tokens to the current password hash without putting that hash in the token.
export const credentialVersion = (passwordHash) =>
  createHash('sha256').update(passwordHash).digest('hex');
