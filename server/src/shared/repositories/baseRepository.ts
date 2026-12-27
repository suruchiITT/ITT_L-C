import type {
  HydratedDocument,
  Model,
  PipelineStage,
  PopulateOptions,
  QueryFilter,
  SortOrder,
  UpdateQuery,
} from 'mongoose';

export interface FindOptions {
  sort?: Record<string, SortOrder>;
  skip?: number;
  limit?: number;
  populate?: PopulateOptions | PopulateOptions[];
}

/** Common database operations. Services never talk to Mongoose models directly. */
export class BaseRepository<TRecord> {
  constructor(protected readonly model: Model<TRecord>) {}

  async create(data: Partial<TRecord>): Promise<HydratedDocument<TRecord>> {
    return new this.model(data).save() as unknown as Promise<HydratedDocument<TRecord>>;
  }

  async createMany(records: Partial<TRecord>[]): Promise<HydratedDocument<TRecord>[]> {
    return (await this.model.insertMany(records)) as unknown as HydratedDocument<TRecord>[];
  }

  async findById(id: unknown, populate: PopulateOptions[] = []): Promise<HydratedDocument<TRecord> | null> {
    return this.model.findById(id).populate(populate) as unknown as HydratedDocument<TRecord> | null;
  }

  async findOne(filter: QueryFilter<TRecord>): Promise<HydratedDocument<TRecord> | null> {
    return this.model.findOne(filter) as unknown as HydratedDocument<TRecord> | null;
  }

  async findMany(filter: QueryFilter<TRecord>, options: FindOptions = {}): Promise<HydratedDocument<TRecord>[]> {
    const { sort = { createdAt: -1 }, skip = 0, limit = 0, populate = [] } = options;
    const query = this.model.find(filter).sort(sort).skip(skip).limit(limit).populate(populate);
    return query as unknown as HydratedDocument<TRecord>[];
  }

  async updateById(id: unknown, update: UpdateQuery<TRecord>): Promise<HydratedDocument<TRecord> | null> {
    return this.updateOne({ _id: id } as QueryFilter<TRecord>, update);
  }

  /** Atomic update: returns null when no record matches the filter any more. */
  async updateOne(
    filter: QueryFilter<TRecord>,
    update: UpdateQuery<TRecord>,
  ): Promise<HydratedDocument<TRecord> | null> {
    const options = { returnDocument: 'after', runValidators: true } as const;
    return this.model.findOneAndUpdate(filter, update, options) as unknown as HydratedDocument<TRecord> | null;
  }

  async updateMany(filter: QueryFilter<TRecord>, update: UpdateQuery<TRecord>): Promise<void> {
    await this.model.updateMany(filter, update);
  }

  async deleteById(id: unknown): Promise<void> {
    await this.model.deleteOne({ _id: id } as QueryFilter<TRecord>);
  }

  async deleteMany(filter: QueryFilter<TRecord>): Promise<void> {
    await this.model.deleteMany(filter);
  }

  async count(filter: QueryFilter<TRecord> = {}): Promise<number> {
    return this.model.countDocuments(filter);
  }

  async exists(filter: QueryFilter<TRecord>): Promise<boolean> {
    return (await this.model.exists(filter)) !== null;
  }

  async aggregate<TResult>(pipeline: PipelineStage[]): Promise<TResult[]> {
    return this.model.aggregate<TResult>(pipeline);
  }

  /** Counts records per value of one field, for example bookings per status. */
  async countBy(fieldName: string, filter: QueryFilter<TRecord> = {}): Promise<Record<string, number>> {
    const rows = await this.aggregate<{ _id: string; total: number }>([
      { $match: filter as PipelineStage.Match['$match'] },
      { $group: { _id: `$${fieldName}`, total: { $sum: 1 } } },
    ]);
    return Object.fromEntries(rows.map(({ _id, total }) => [_id, total]));
  }
}
