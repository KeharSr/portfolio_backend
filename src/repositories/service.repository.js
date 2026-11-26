import BaseRepository from './base.repository.js';

class ServiceRepository extends BaseRepository {
  constructor() {
    super('service');
  }
}

export default new ServiceRepository();
