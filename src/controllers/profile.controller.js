import profileService from '../services/profile.service.js';
import { success } from '../utils/response.js';

const get = async (req, res) => {
  success(res, await profileService.get());
};

const upsert = async (req, res) => {
  success(res, await profileService.upsert(req.body), 200, 'Profile saved');
};

export { get, upsert };
