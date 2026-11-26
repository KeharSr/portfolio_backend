import { Router } from 'express';
import * as controller from '../controllers/media.controller.js';
import upload from '../middlewares/upload.js';
import validate from '../middlewares/validate.js';
import { requireAuth } from '../middlewares/auth.js';
import { idParam } from '../validators/common.js';
import { media } from '../validators/index.js';

const router = Router();

// All media management is admin-only; the files themselves are public at /uploads/...
router.use(requireAuth);

router.post('/', upload, validate(media.upload), controller.upload);
router.get('/', validate(media.query, 'query'), controller.list);
router.get('/:id', validate(idParam, 'params'), controller.getById);
router.patch('/:id', validate(idParam, 'params'), validate(media.update), controller.update);
router.delete('/:id', validate(idParam, 'params'), controller.remove);

export default router;
