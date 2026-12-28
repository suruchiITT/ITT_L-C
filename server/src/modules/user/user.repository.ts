import { BaseRepository } from '../../shared/repositories/baseRepository';
import { type UserDocument, UserModel, type UserRecord } from './user.model';

class UserRepository extends BaseRepository<UserRecord> {
  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.findOne({ email: email.toLowerCase() });
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.model.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  }
}

export const userRepository = new UserRepository(UserModel);
