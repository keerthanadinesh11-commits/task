import { getAllTasks, createTask, assignTask, updateTask } from '../services/taskService';
import { getAllNotifications, getNotification } from '../services/notificationService';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get:  jest.fn(),
    post: jest.fn(),
    put:  jest.fn(),
  },
}));

import api from '../services/api';

describe('taskService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('getAllTasks calls GET /tasks', async () => {
    api.get.mockResolvedValueOnce({ data: [{ id: 1, title: 'Fix bug' }] });
    const tasks = await getAllTasks();
    expect(api.get).toHaveBeenCalledWith('/tasks');
    expect(tasks).toHaveLength(1);
  });

  it('createTask calls POST /tasks', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 2, title: 'New task' } });
    const result = await createTask({ title: 'New task' });
    expect(api.post).toHaveBeenCalledWith('/tasks', { title: 'New task' });
    expect(result.id).toBe(2);
  });

  it('assignTask calls POST /tasks/assign', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 3, status: 'ASSIGNED' } });
    const result = await assignTask({ title: 'T', assignee: 'a@x.com' });
    expect(api.post).toHaveBeenCalledWith('/tasks/assign', expect.objectContaining({ title: 'T' }));
    expect(result.status).toBe('ASSIGNED');
  });

  it('updateTask calls PUT /tasks/:id', async () => {
    api.put.mockResolvedValueOnce({ data: { id: 1, status: 'COMPLETED' } });
    const result = await updateTask(1, { status: 'COMPLETED' });
    expect(api.put).toHaveBeenCalledWith('/tasks/1', { status: 'COMPLETED' });
    expect(result.status).toBe('COMPLETED');
  });
});

describe('notificationService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('getAllNotifications calls GET /notifications', async () => {
    api.get.mockResolvedValueOnce({ data: [{ id: 1, message: 'Task assigned' }] });
    const result = await getAllNotifications();
    expect(api.get).toHaveBeenCalledWith('/notifications');
    expect(result).toHaveLength(1);
  });

  it('getNotification calls GET /notifications/:id', async () => {
    api.get.mockResolvedValueOnce({ data: { id: 5, message: 'Done' } });
    const result = await getNotification(5);
    expect(api.get).toHaveBeenCalledWith('/notifications/5');
    expect(result.id).toBe(5);
  });
});
