import { Router } from 'express';
import controller from '../controllers/contactMessage.controller.js';
import validate from '../middlewares/validate.js';
import { requireAuth } from '../middlewares/auth.js';
import { idParam } from '../validators/common.js';
import { contactMessage } from '../validators/index.js';

const router = Router();

router.post('/', validate(contactMessage.create), controller.create); // public contact form
router.get('/', requireAuth, controller.list); // ?isRead=false
router.get('/:id', requireAuth, validate(idParam, 'params'), controller.getById);
router.patch('/:id/read', requireAuth, validate(idParam, 'params'), validate(contactMessage.markRead), controller.markRead);
router.delete('/:id', requireAuth, validate(idParam, 'params'), controller.remove);

export default router;
