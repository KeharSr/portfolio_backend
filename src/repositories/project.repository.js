import BaseRepository from './base.repository.js';

class ProjectRepository extends BaseRepository {
  constructor() {
    super('project');
  }

  findBySlug(slug) {
    return this.model.findUnique({ where: { slug } });
  }
}

export default new ProjectRepository();
