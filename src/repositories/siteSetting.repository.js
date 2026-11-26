import BaseRepository from './base.repository.js';

class SiteSettingRepository extends BaseRepository {
  constructor() {
    super('siteSetting', { defaultOrderBy: { key: 'asc' } });
  }

  findByKey(key) {
    return this.model.findUnique({ where: { key } });
  }

  upsertByKey(key, data) {
    return this.model.upsert({
      where: { key },
      create: { key, ...data },
      update: data,
    });
  }

  deleteByKey(key) {
    return this.model.delete({ where: { key } });
  }

  bulkUpsert(entries) {
    return this.prisma.$transaction(
      Object.entries(entries).map(([key, value]) => this.upsertByKey(key, { value })),
    );
  }
}

export default new SiteSettingRepository();
