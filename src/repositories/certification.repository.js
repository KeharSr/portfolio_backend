import BaseRepository from './base.repository.js';

class CertificationRepository extends BaseRepository {
  constructor() {
    super('certification');
  }
}

export default new CertificationRepository();
