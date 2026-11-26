import BaseRepository from './base.repository.js';

class MediaRepository extends BaseRepository {
  constructor() {
    super('media', { defaultOrderBy: { createdAt: 'desc' } });
  }
}

export default new MediaRepository();
