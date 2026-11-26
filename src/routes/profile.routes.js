import { Router } from 'express';
import * as controller from '../controllers/profile.controller.js';
import validate from '../middlewares/validate.js';
import { requireAuth } from '../middlewares/auth.js';
import { profile } from '../validators/index.js';

const router = Router();

router.get('/', controller.get);
router.put('/', requireAuth, validate(profile), controller.upsert);
router.patch('/', requireAuth, validate(profile), controller.upsert);

export default router;
