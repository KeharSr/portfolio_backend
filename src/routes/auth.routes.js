import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import validate from '../middlewares/validate.js';
import { requireAuth } from '../middlewares/auth.js';
import { auth } from '../validators/index.js';

const router = Router();

router.post('/register', validate(auth.register), controller.register);
router.post('/login', validate(auth.login), controller.login);
router.get('/me', requireAuth, controller.me);
router.patch('/password', requireAuth, validate(auth.changePassword), controller.changePassword);

export default router;
