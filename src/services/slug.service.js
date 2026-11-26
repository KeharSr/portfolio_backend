import BaseService from './base.service.js';
import ApiError from '../utils/ApiError.js';
import uniqueSlug from './uniqueSlug.js';

// Shared rules for resources identified by a title and a unique slug.
export default class SlugService extends BaseService {
  async prepareData(data, existing) {
    const result = { ...data };
    if (data.slug || (!existing && data.title)) {
      result.slug = await uniqueSlug(this.repository, data.slug || data.title, existing?.id);
    }
    return result;
  }

  async getBySlug(slug, { includeHidden = false, include } = {}) {
    const record = await this.repository.findBySlug(slug, { include });
    if (!record || (!includeHidden && !record.isVisible)) {
      throw ApiError.notFound(`${this.name} not found`);
    }
    return record;
  }
}
