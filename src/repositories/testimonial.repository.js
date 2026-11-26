import BaseRepository from './base.repository.js';

class TestimonialRepository extends BaseRepository {
  constructor() {
    super('testimonial');
  }
}

export default new TestimonialRepository();
