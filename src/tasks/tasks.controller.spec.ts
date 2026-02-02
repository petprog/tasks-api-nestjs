import { Test, TestingModule } from '@nestjs/testing';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { Task } from './entities/task.entity';
import { TaskLabel } from './entities/task-label.entity';
import { PaginationResponse } from '../common/pagination.response';
import { User } from '../users/user.entity';

describe('TasksController (unit)', () => {
  let controller: TasksController;
  let tasksService: jest.Mocked<Partial<TasksService>>;

  const user = { id: 'user-1' } as User; // 👈 shared mock user

  beforeEach(async () => {
    tasksService = {
      findAll: jest.fn().mockResolvedValue([[], 0]),
      findAllLabels: jest.fn().mockResolvedValue([[], 0]),
      findOne: jest.fn().mockResolvedValue({
        id: '1',
        title: 'Test Task',
        userId: 'user-1',
      } as Task),
      addLabels: jest
        .fn()
        .mockResolvedValue({ id: '1', title: 'Test Task' } as Task),
      removeLabels: jest.fn(),
      update: jest
        .fn()
        .mockResolvedValue({ id: '1', title: 'Updated Task' } as Task),
      delete: jest.fn(),
      create: jest
        .fn()
        .mockResolvedValue({ id: '1', title: 'New Task' } as Task),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [{ provide: TasksService, useValue: tasksService }],
    }).compile();

    controller = module.get<TasksController>(TasksController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ---------- findAll ----------
  it('should fetch all tasks with pagination metadata', async () => {
    const pagination = { page: 1, perPage: 10 } as any;

    const result: PaginationResponse<Task> = await controller.findAll(
      {} as any,
      pagination,
      user,
    );

    expect(tasksService.findAll).toHaveBeenCalledWith({}, pagination, 'user-1');

    expect(result).toEqual({
      message: 'Tasks fetched successfully',
      data: [],
      metadata: {
        page: 1,
        perPage: 10,
        total: 0,
        pages: 0,
      },
    });
  });

  // ---------- findAllLabels ----------
  it('should fetch all labels', async () => {
    const pagination = { page: 1, perPage: 10 } as any;

    const result: PaginationResponse<TaskLabel> =
      await controller.findAllLabels({} as any, pagination);

    expect(tasksService.findAllLabels).toHaveBeenCalledWith({}, pagination);
    expect(result.data).toEqual([]);
  });

  // ---------- findOne ----------
  it('should find one task (with ownership)', async () => {
    const result = await controller.findOne({ id: '1' } as any, user);

    expect(tasksService.findOne).toHaveBeenCalledWith('1', 'user-1');
    expect(result.id).toBe('1');
  });

  // ---------- create ----------
  it('should create a task with current user id', async () => {
    const dto = { title: 'New Task' };

    const result = await controller.create(dto as any, user);

    expect(tasksService.create).toHaveBeenCalledWith({
      ...dto,
      userId: 'user-1',
    });

    expect(result.id).toBe('1');
  });

  // ---------- update ----------
  it('should update a task', async () => {
    const dto = { title: 'Updated Task' };

    const result = await controller.updateTaskStatus(
      { id: '1' } as any,
      dto as any,
      user,
    );

    expect(tasksService.update).toHaveBeenCalledWith('1', dto, 'user-1');
    expect(result.title).toBe('Updated Task');
  });

  // ---------- add labels ----------
  it('should add labels', async () => {
    const dto = [{ name: 'Label1' }];

    const result = await controller.addLabels(
      { id: '1' } as any,
      dto as any,
      user,
    );

    expect(tasksService.addLabels).toHaveBeenCalledWith('1', dto, 'user-1');
    expect(result.id).toBe('1');
  });

  // ---------- remove labels ----------
  it('should remove labels', async () => {
    const labels = ['Label1'];

    await controller.removeLabels({ id: '1' } as any, labels, user);

    expect(tasksService.removeLabels).toHaveBeenCalledWith(
      '1',
      labels,
      'user-1',
    );
  });

  // ---------- delete ----------
  it('should delete a task', async () => {
    await controller.delete({ id: '1' } as any, user);

    expect(tasksService.delete).toHaveBeenCalledWith('1', 'user-1');
  });
});
