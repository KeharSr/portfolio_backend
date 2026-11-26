import BaseController from './base.controller.js';
import projectService from '../services/project.service.js';
import { success } from '../utils/response.js';

class ProjectController extends BaseController {
  getBySlug = async (req, res) => {
    const data = await this.service.getBySlug(req.params.slug, {
      includeHidden: BaseController.includeHidden(req),
    });
    success(res, data);
  };
}

export default new ProjectController(projectService);
