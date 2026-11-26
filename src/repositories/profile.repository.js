import BaseRepository from './base.repository.js';

class ProfileRepository extends BaseRepository {
  constructor() {
    super('profile', { defaultOrderBy: { createdAt: 'asc' } });
  }

  // The portfolio has a single profile row.
  findFirst() {
    return this.model.findFirst({ orderBy: { createdAt: 'asc' } });
  }
}

export default new ProfileRepository();
