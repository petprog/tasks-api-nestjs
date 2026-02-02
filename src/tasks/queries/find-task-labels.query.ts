import { IsEnum, IsOptional } from 'class-validator';
import { TaskStatus } from '../enums/task-status.enum';

export class FindTaskLabelsQuery {
  @IsOptional()
  @IsEnum(TaskStatus)
  name?: string;
}
