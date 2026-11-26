import { neonStorageBucket } from '../config/env.js';

// Load only the configured storage provider.
const storage = await import(neonStorageBucket
  ? './neon.storage.js'
  : './local.storage.js');

export default storage;
