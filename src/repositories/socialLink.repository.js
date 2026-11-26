import BaseRepository from './base.repository.js';

class SocialLinkRepository extends BaseRepository {
  constructor() {
    super('socialLink');
  }
}

export default new SocialLinkRepository();
