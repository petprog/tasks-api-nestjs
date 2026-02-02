import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TaskStatus } from './enums/task-status.enum';
import { CreateTaskDto } from './dtos/create-task.dto';
import { UpdateTaskStatusDto } from './dtos/update-task-status.dto';
import { UpdateTaskDto } from './dtos/update-task.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Task } from './entities/task.entity';
import { FindOptionsWhere, ILike, Like, Repository } from 'typeorm';
import { CreateTaskLabelDto } from './dtos/create-task-label.dto';
import { TaskLabel } from './entities/task-label.entity';
import { FindTasksQuery } from './queries/find-tasks.query';
import { PaginationParam } from '../common/pagination.param';
import { FindTaskLabelsQuery } from './queries/find-task-labels.query';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasksRepository: Repository<Task>,
    @InjectRepository(TaskLabel)
    private readonly taskLabelsRepository: Repository<TaskLabel>,
  ) {}

  // async findAll(
  //   filters: FindTasksQuery,
  //   pagination: PaginationParam,
  // ): Promise<[Task[], number]> {
  //   const { page, perPage } = pagination;
  //   const { status, search } = filters;

  //   return this.tasksRepository.findAndCount({
  //     where: [
  //       {
  //         status,
  //         title: search ? ILike(`%${search}%`) : undefined,
  //       },
  //       {
  //         status,
  //         description: search ? ILike(`%${search}%`) : undefined,
  //       },
  //     ],
  //     relations: ['labels'],
  //     skip: (page - 1) * perPage,
  //     take: perPage,
  //   });
  // }

  // async findAll(
  //   filters: FindTasksQuery,
  //   pagination: PaginationParam,
  // ): Promise<[Task[], number]> {
  //   const { page, perPage } = pagination;
  //   const { status, search } = filters;

  //   let where: FindOptionsWhere<Task> | FindOptionsWhere<Task>[] = {};

  //   if (status && search) {
  //     where = [
  //       { status, title: ILike(`%${search}%`) },
  //       { status, description: ILike(`%${search}%`) },
  //     ];
  //   } else if (status) {
  //     where.status = status;
  //   } else if (search) {
  //     where = [
  //       { title: ILike(`%${search}%`) },
  //       { description: ILike(`%${search}%`) },
  //     ];
  //   }

  //   return this.tasksRepository.findAndCount({
  //     where,
  //     relations: ['labels'],
  //     skip: (page - 1) * perPage,
  //     take: perPage,
  //   });
  // }

  async findAll(
    filters: FindTasksQuery,
    pagination: PaginationParam,
    userId: string,
  ): Promise<[Task[], number]> {
    const { page, perPage } = pagination;
    const { status, search, labels, sortBy, sortOrder } = filters;

    const queryBuilder = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.labels', 'labels') // alias -> labels
      .skip((page - 1) * perPage)
      .take(perPage);
    queryBuilder.andWhere('task.userId = :userId', { userId });

    if (status) {
      queryBuilder.andWhere('task.status = :status', { status });
    }

    if (search) {
      queryBuilder.andWhere(
        '(task.title ILIKE :search OR task.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (labels?.length) {
      // task.id in [taskIds from (tl.taskId)s]
      const subQuery = queryBuilder
        .subQuery()
        .from('task_label', 'tl')
        .select('tl.taskId')
        .where('tl.name IN (:...labels)', { labels })
        .getQuery();
      queryBuilder.andWhere(`task.id IN ${subQuery}`, { labels });
      // previous code -> queryBuilder.andWhere('labels.name IN (:...labels)', { labels });
    }
    queryBuilder.orderBy(`task.${sortBy}`, sortOrder);
    return queryBuilder.getManyAndCount();
  }

  async findAllLabels(
    filters: FindTaskLabelsQuery,
    pagination: PaginationParam,
  ): Promise<[TaskLabel[], number]> {
    const { page, perPage } = pagination;
    return this.taskLabelsRepository.findAndCount({
      where: {
        name: filters.name,
      },
      skip: (page - 1) * perPage,
      take: perPage,
    });
  }

  async findOne(id: string, userId: string): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: ['labels'],
    });

    if (!task) {
      throw new NotFoundException(`Task not found`);
    }

    this.ensureOwner(task, userId);

    return task;
  }

  async create(createTaskDto: CreateTaskDto): Promise<Task> {
    if (createTaskDto.labels) {
      createTaskDto.labels = this.getUniqueLabels(createTaskDto.labels);
    }
    const task = this.tasksRepository.create(createTaskDto);
    return this.tasksRepository.save(task);
  }

  async updateStatus(
    id: string,
    updateTaskStatusDto: UpdateTaskStatusDto,
    userId: string,
  ): Promise<Task> {
    const task = await this.findOne(id, userId);
    Object.assign(task, updateTaskStatusDto);
    return this.tasksRepository.save(task);
  }

  async update(
    id: string,
    updateTaskDto: UpdateTaskDto,
    userId: string,
  ): Promise<Task> {
    const task = await this.findOne(id, userId);

    if (!Object.keys(updateTaskDto).length) {
      return task;
    }

    if (
      updateTaskDto.status &&
      !this.isValidStatusTransition(task.status, updateTaskDto.status)
    ) {
      throw new BadRequestException(
        `Invalid transition from ${task.status} -> ${updateTaskDto.status}`,
      );
    }

    if (updateTaskDto.labels) {
      updateTaskDto.labels = this.getUniqueLabels(updateTaskDto.labels);
    }

    Object.assign(task, updateTaskDto);

    return this.tasksRepository.save(task);
  }

  async delete(id: string, userId: string): Promise<void> {
    const task = await this.findOne(id, userId);
    await this.tasksRepository.remove(task);
  }

  async addLabels(
    id: string,
    taskLabelDtos: CreateTaskLabelDto[],
    userId: string,
  ): Promise<Task> {
    const task = await this.findOne(id, userId);

    if (!taskLabelDtos.length) {
      return task;
    }

    const existingNames = new Set(task.labels.map((label) => label.name));

    const uniqueNewLabels = taskLabelDtos
      .filter((dto) => !existingNames.has(dto.name))
      .map((dto) => this.taskLabelsRepository.create(dto));

    if (!uniqueNewLabels.length) {
      return task;
    }

    task.labels = [...(task.labels || []), ...uniqueNewLabels];

    return this.tasksRepository.save(task);
  }

  async removeLabels(
    id: string,
    labels: string[],
    userId: string,
  ): Promise<void> {
    const task = await this.findOne(id, userId);
    if (!labels.length) {
      return;
    }
    const labelsToRemove = new Set(labels);
    task.labels = task.labels.filter(
      (label) => !labelsToRemove.has(label.name),
    );

    this.tasksRepository.save(task);
  }

  private isValidStatusTransition(
    currentStatus: TaskStatus,
    newStatus: TaskStatus,
  ): boolean {
    const statusOrder = [
      TaskStatus.OPEN,
      TaskStatus.IN_PROGRESS,
      TaskStatus.DONE,
    ];

    const currentIndex = statusOrder.indexOf(currentStatus);
    const newIndex = statusOrder.indexOf(newStatus);

    return newIndex === currentIndex || newIndex === currentIndex + 1;
  }

  private getUniqueLabels(
    labelDtos: CreateTaskLabelDto[],
  ): CreateTaskLabelDto[] {
    const uniqueNames = [...new Set(labelDtos.map((label) => label.name))];
    return uniqueNames.map((name) => ({ name }));
  }

  private ensureOwner(task: Task, userId: string) {
    if (task.userId !== userId) {
      throw new ForbiddenException('You do not have access to this task');
    }
  }
}
