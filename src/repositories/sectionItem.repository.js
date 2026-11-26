import BaseRepository from './base.repository.js';

class SectionItemRepository extends BaseRepository {
  constructor() {
    super('sectionItem');
  }
}

export default new SectionItemRepository();
