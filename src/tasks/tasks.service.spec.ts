import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { TaskLabel } from './entities/task-label.entity';

describe('TasksService (unit)', () => {
  let service: TasksService;
  let taskRepository: Partial<Repository<Task>>;
  let labelRepository: Partial<Repository<TaskLabel>>;

  beforeEach(async () => {
    taskRepository = {
      find: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest
        .fn()
        .mockImplementation((task) => Promise.resolve({ id: '1', ...task })),
      remove: jest.fn(),
    };

    labelRepository = {
      find: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest
        .fn()
        .mockImplementation((label) => Promise.resolve({ id: '1', ...label })),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getRepositoryToken(Task), useValue: taskRepository },
        { provide: getRepositoryToken(TaskLabel), useValue: labelRepository },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a task', async () => {
    const taskDto = { title: 'New Task' } as any;
    const result = await service.create(taskDto);
    expect(taskRepository.create).toHaveBeenCalledWith(taskDto);
    expect(taskRepository.save).toHaveBeenCalledWith(taskDto);
    expect(result).toEqual({ id: '1', ...taskDto });
  });
});
