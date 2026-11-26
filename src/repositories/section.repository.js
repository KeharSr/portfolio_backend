import BaseRepository from './base.repository.js';

class SectionRepository extends BaseRepository {
  constructor() {
    super('section');
  }

  findBySlug(slug, { include } = {}) {
    return this.model.findUnique({ where: { slug }, include });
  }
}

export default new SectionRepository();
