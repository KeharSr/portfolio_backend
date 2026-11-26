import BaseService from './base.service.js';
import ApiError from '../utils/ApiError.js';
import sectionItemRepository from '../repositories/sectionItem.repository.js';
import sectionRepository from '../repositories/section.repository.js';

class SectionItemService extends BaseService {
  constructor() {
    super(sectionItemRepository, { name: 'Section item' });
  }

  async ensureSection(sectionId, includeHidden) {
    const section = await sectionRepository.findById(sectionId);
    if (!section || (!includeHidden && !section.isVisible)) {
      throw ApiError.notFound('Section not found');
    }
    return section;
  }

  async listBySection(sectionId, { includeHidden = false } = {}) {
    await this.ensureSection(sectionId, includeHidden);
    return this.repository.findMany({
      where: { sectionId, ...(includeHidden ? {} : { isVisible: true }) },
    });
  }

  async getInSection(sectionId, id, { includeHidden = false } = {}) {
    await this.ensureSection(sectionId, includeHidden);
    const item = await this.getById(id, { includeHidden });
    if (item.sectionId !== sectionId) throw ApiError.notFound('Section item not found');
    return item;
  }

  async createInSection(sectionId, data) {
    await this.ensureSection(sectionId, true);
    return this.repository.create({ ...data, sectionId });
  }

  async updateInSection(sectionId, id, data) {
    await this.getInSection(sectionId, id, { includeHidden: true });
    return this.repository.update(id, data);
  }

  async removeInSection(sectionId, id) {
    await this.getInSection(sectionId, id, { includeHidden: true });
    await this.repository.delete(id);
  }

  async reorderInSection(sectionId, items) {
    await this.ensureSection(sectionId, true);
    // Fetch only IDs in this request instead of loading every item and its content.
    const existing = await this.repository.findMany({
      where: { sectionId, id: { in: items.map((item) => item.id) } },
      select: { id: true },
      orderBy: [],
    });
    const ids = new Set(existing.map((i) => i.id));
    if (items.some((i) => !ids.has(i.id))) {
      throw ApiError.badRequest('All items must belong to this section');
    }
    return this.repository.reorder(items);
  }
}

export default new SectionItemService();
