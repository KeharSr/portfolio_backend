import BaseRepository from './base.repository.js';

class UserRepository extends BaseRepository {
  constructor() {
    super('user', { defaultOrderBy: { createdAt: 'asc' } });
  }

  findByEmail(email) {
    return this.model.findUnique({ where: { email } });
  }
}

export default new UserRepository();
