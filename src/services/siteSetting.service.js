import ApiError from '../utils/ApiError.js';
import siteSettingRepository from '../repositories/siteSetting.repository.js';

class SiteSettingService {
  list() {
    return siteSettingRepository.findMany();
  }

  // { heroTitle: "...", footerText: "..." }
  async asMap() {
    const settings = await siteSettingRepository.findMany();
    return Object.fromEntries(settings.map((s) => [s.key, s.value]));
  }

  async getByKey(key) {
    const setting = await siteSettingRepository.findByKey(key);
    if (!setting) throw ApiError.notFound(`Setting "${key}" not found`);
    return setting;
  }

  upsert(key, { value, description }) {
    return siteSettingRepository.upsertByKey(key, { value, description });
  }

  bulkUpsert(entries) {
    return siteSettingRepository.bulkUpsert(entries);
  }

  async remove(key) {
    await this.getByKey(key);
    await siteSettingRepository.deleteByKey(key);
  }
}

export default new SiteSettingService();
