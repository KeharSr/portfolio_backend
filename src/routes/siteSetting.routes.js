import { Router } from 'express';
import * as controller from '../controllers/siteSetting.controller.js';
import validate from '../middlewares/validate.js';
import { requireAuth } from '../middlewares/auth.js';
import { settings } from '../validators/index.js';

const router = Router();

router.get('/', controller.list); // ?format=map for { key: value }
router.put('/', requireAuth, validate(settings.bulk), controller.bulkUpsert);
router.get('/:key', controller.get);
router.put('/:key', requireAuth, validate(settings.upsert), controller.upsert);
router.delete('/:key', requireAuth, controller.remove);

export default router;
