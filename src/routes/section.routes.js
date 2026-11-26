import { Router } from 'express';
import crudRouter from './crudRouter.js';
import sectionController from '../controllers/section.controller.js';
import * as itemController from '../controllers/sectionItem.controller.js';
import validate from '../middlewares/validate.js';
import { requireAuth, optionalAuth } from '../middlewares/auth.js';
import { z, reorderSchema } from '../validators/common.js';
import { section, sectionItem } from '../validators/index.js';

const sectionParam = z.object({ sectionId: z.uuid() });
const itemParams = z.object({ sectionId: z.uuid(), id: z.uuid() });

const router = crudRouter(sectionController, section, {
  extend: (r) => {
    r.get('/slug/:slug', optionalAuth, sectionController.getBySlug);

    // Nested items: /sections/:sectionId/items
    const items = Router({ mergeParams: true });
    items.get('/', optionalAuth, validate(sectionParam, 'params'), itemController.list);
    items.post('/', requireAuth, validate(sectionParam, 'params'), validate(sectionItem.create), itemController.create);
    items.patch('/reorder', requireAuth, validate(sectionParam, 'params'), validate(reorderSchema), itemController.reorder);
    items.get('/:id', optionalAuth, validate(itemParams, 'params'), itemController.getById);
    items.patch('/:id', requireAuth, validate(itemParams, 'params'), validate(sectionItem.update), itemController.update);
    items.put('/:id', requireAuth, validate(itemParams, 'params'), validate(sectionItem.update), itemController.update);
    items.delete('/:id', requireAuth, validate(itemParams, 'params'), itemController.remove);
    r.use('/:sectionId/items', items);
  },
});

export default router;
