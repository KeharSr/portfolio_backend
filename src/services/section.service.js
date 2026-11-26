import SlugService from './slug.service.js';
import ApiError from '../utils/ApiError.js';
import sectionRepository from '../repositories/section.repository.js';

const itemsInclude = (includeHidden) => ({
  items: {
    where: includeHidden ? {} : { isVisible: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
  },
});

class SectionService extends SlugService {
  constructor() {
    super(sectionRepository, { name: 'Section', filterableFields: ['type'] });
  }

  list({ query, includeHidden = false } = {}) {
    return this.repository.findMany({
      where: this.buildWhere(query, includeHidden),
      include: itemsInclude(includeHidden),
    });
  }

  async getById(id, { includeHidden = false } = {}) {
    const section = await this.repository.findById(id, { include: itemsInclude(includeHidden) });
    if (!section || (!includeHidden && !section.isVisible)) {
      throw ApiError.notFound('Section not found');
    }
    return section;
  }

  getBySlug(slug, { includeHidden = false } = {}) {
    return super.getBySlug(slug, { includeHidden, include: itemsInclude(includeHidden) });
  }
}

export default new SectionService();
