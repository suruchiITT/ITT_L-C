import { BaseRepository } from '../../shared/repositories/baseRepository';
import { TaskModel, type TaskRecord } from './task.model';

export const taskRepository = new BaseRepository<TaskRecord>(TaskModel);
