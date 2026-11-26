import BaseRepository from './base.repository.js';

class EducationRepository extends BaseRepository {
  constructor() {
    super('education');
  }
}

export default new EducationRepository();
