import BaseRepository from './base.repository.js';

class ContactMessageRepository extends BaseRepository {
  constructor() {
    super('contactMessage', { defaultOrderBy: { createdAt: 'desc' } });
  }
}

export default new ContactMessageRepository();
