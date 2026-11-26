import {
  neonStorageBucket, neonStorageEndpoint, neonStorageRegion, neonStorageAccessKey,
  neonStorageSecretKey, neonStoragePublicUrl,
} from '../config/env.js';
import { createNeonStorage } from './neon.client.js';

const storage = createNeonStorage({
  bucket: neonStorageBucket,
  endpoint: neonStorageEndpoint,
  region: neonStorageRegion,
  accessKeyId: neonStorageAccessKey,
  secretAccessKey: neonStorageSecretKey,
  publicUrl: neonStoragePublicUrl,
});

export const { save, remove, publicPath } = storage;
