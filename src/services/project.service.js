import SlugService from './slug.service.js';
import projectRepository from '../repositories/project.repository.js';

class ProjectService extends SlugService {
  constructor() {
    super(projectRepository, {
      name: 'Project',
      filterableFields: ['category', 'isFeatured'],
      booleanFields: ['isFeatured'],
    });
  }
}

export default new ProjectService();
