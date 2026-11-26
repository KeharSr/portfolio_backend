import BaseRepository from './base.repository.js';

class ExperienceRepository extends BaseRepository {
  constructor() {
    super('experience');
  }
}

export default new ExperienceRepository();
