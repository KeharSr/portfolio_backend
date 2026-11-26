import { cloudinaryUrl } from '../config/env.js';

// Load only the configured storage provider.
const storage = await import(cloudinaryUrl ? './cloudinary.storage.js' : './local.storage.js');

export default storage;
