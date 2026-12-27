import { BaseRepository } from '../../shared/repositories/baseRepository';
import { SystemConfigModel, type SystemConfigRecord } from './systemConfig.model';

class SystemConfigRepository extends BaseRepository<SystemConfigRecord> {
  /** Creates the single settings record with defaults the first time it is needed. */
  async saveGlobal(changes: Partial<SystemConfigRecord> = {}) {
    const options = { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true } as const;
    return this.model.findOneAndUpdate({ key: 'GLOBAL' }, changes, options).orFail();
  }
}

const systemConfigRepository = new SystemConfigRepository(SystemConfigModel);

export const systemConfigService = {
  getConfig: () => systemConfigRepository.saveGlobal(),
  updateConfig: (changes: Partial<SystemConfigRecord>) => systemConfigRepository.saveGlobal(changes),
};
