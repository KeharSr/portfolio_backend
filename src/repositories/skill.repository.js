import BaseRepository from './base.repository.js';

class SkillRepository extends BaseRepository {
  constructor() {
    super('skill');
  }
}

export default new SkillRepository();
