import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dtos/create-task.dto';
import { FindOneParam } from './params/find-one.params';
import { UpdateTaskDto } from './dtos/update-task.dto';
import { Task } from './entities/task.entity';
import { CreateTaskLabelDto } from './dtos/create-task-label.dto';
import { FindTasksQuery } from './queries/find-tasks.query';
import { PaginationParam } from '../common/pagination.param';
import { PaginationResponse } from '../common/pagination.response';
import { TaskLabel } from './entities/task-label.entity';
import { FindTaskLabelsQuery } from './queries/find-task-labels.query';
import { CurrentUser } from '../users/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { AuthGuard } from '../users/guards/auth.guard';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}
  @Get()
  async findAll(
    @Query() filters: FindTasksQuery,
    @Query() pagination: PaginationParam,
    @CurrentUser() user: User,
  ): Promise<PaginationResponse<Task>> {
    const [tasks, total] = await this.tasksService.findAll(
      filters,
      pagination,
      user.id,
    );
    const totalPages = Math.ceil(total / pagination.perPage);
    return {
      message: 'Tasks fetched successfully',
      data: tasks,
      metadata: {
        ...pagination,
        total: total,
        pages: totalPages,
      },
    };
  }

  @Get('labels')
  async findAllLabels(
    @Query() filters: FindTaskLabelsQuery,
    @Query() pagination: PaginationParam,
  ): Promise<PaginationResponse<TaskLabel>> {
    const [taskLabels, total] = await this.tasksService.findAllLabels(
      filters,
      pagination,
    );
    const totalPages = Math.ceil(total / pagination.perPage);
    return {
      message: 'Task Labels fetched successfully',
      data: taskLabels,
      metadata: {
        ...pagination,
        total: total,
        pages: totalPages,
      },
    };
  }

  @Get(':id')
  async findOne(
    @Param() { id }: FindOneParam,
    @CurrentUser() user: User,
  ): Promise<Task> {
    return this.tasksService.findOne(id, user.id);
  }

  // @Patch('/:id/status')
  // updateTaskStatus(
  //   @Param() params: FindOneParams,
  //   @Body() updateTaskDto: UpdateTaskStatusDto,
  // ) {
  //   return this.tasksService.updateStatus(params.id, updateTaskDto);
  // }

  @Post(':id/labels')
  async addLabels(
    @Param() { id }: FindOneParam,
    @Body() createTaskLabelDtos: CreateTaskLabelDto[],
    @CurrentUser() user: User,
  ): Promise<Task> {
    return this.tasksService.addLabels(id, createTaskLabelDtos, user.id);
  }

  @Delete(':id/labels')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeLabels(
    @Param() { id }: FindOneParam,
    @Body() labels: string[],
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.tasksService.removeLabels(id, labels, user.id);
  }

  @Patch(':id')
  async updateTaskStatus(
    @Param() { id }: FindOneParam,
    @Body() updateTaskDto: UpdateTaskDto,
    @CurrentUser() user: User,
  ): Promise<Task> {
    return this.tasksService.update(id, updateTaskDto, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @Param() { id }: FindOneParam,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.tasksService.delete(id, user.id);
  }

  @Post()
  async create(
    @Body() createTaskDto: CreateTaskDto,
    @CurrentUser() user: User,
  ): Promise<Task> {
    return this.tasksService.create({ ...createTaskDto, userId: user.id });
  }
}
