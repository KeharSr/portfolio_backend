import BaseController from './base.controller.js';
import sectionService from '../services/section.service.js';
import { success } from '../utils/response.js';

class SectionController extends BaseController {
  getBySlug = async (req, res) => {
    const data = await this.service.getBySlug(req.params.slug, {
      includeHidden: BaseController.includeHidden(req),
    });
    success(res, data);
  };
}

export default new SectionController(sectionService);
