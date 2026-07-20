/**
 * taskServiceExtended.test.js — tests for file upload/download functions
 */
jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

import api from '../services/api';
import {
  getAllTasks,
  createTask,
  updateTask,
  assignTask,
  uploadCompletedFile,
  deleteCompletedFile,
} from '../services/taskService';

describe('taskService — file operations', () => {
  beforeEach(() => jest.clearAllMocks());

  it('getAllTasks calls GET /tasks', async () => {
    api.get.mockResolvedValueOnce({ data: [{ id: 1, title: 'T' }] });
    const result = await getAllTasks();
    expect(api.get).toHaveBeenCalledWith('/tasks');
    expect(result[0].title).toBe('T');
  });

  it('createTask calls POST /tasks', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1, title: 'New' } });
    const result = await createTask({ title: 'New' });
    expect(api.post).toHaveBeenCalledWith('/tasks', { title: 'New' });
    expect(result.id).toBe(1);
  });

  it('updateTask calls PUT /tasks/:id', async () => {
    api.put.mockResolvedValueOnce({ data: { id: 1, status: 'COMPLETED' } });
    const result = await updateTask(1, { status: 'COMPLETED' });
    expect(api.put).toHaveBeenCalledWith('/tasks/1', { status: 'COMPLETED' });
    expect(result.status).toBe('COMPLETED');
  });

  it('assignTask without file calls POST /tasks/assign with JSON', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1, status: 'ASSIGNED' } });
    const result = await assignTask({ title: 'T', assignee: 'u@x.com' }, null);
    expect(api.post).toHaveBeenCalledWith('/tasks/assign', { title: 'T', assignee: 'u@x.com' });
    expect(result.status).toBe('ASSIGNED');
  });

  it('assignTask with file calls POST /tasks/assign with FormData', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1, status: 'ASSIGNED' } });
    const mockFile = new File(['content'], 'test.pdf', { type: 'application/pdf' });
    await assignTask({ title: 'T', assignee: 'u@x.com' }, mockFile);
    expect(api.post).toHaveBeenCalledWith(
      '/tasks/assign',
      expect.any(FormData),
      expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } })
    );
  });

  it('uploadCompletedFile calls POST /tasks/:id/upload-completed', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1, hasCompletedFile: true } });
    const mockFile = new File(['zip'], 'work.zip', { type: 'application/zip' });
    await uploadCompletedFile(1, mockFile);
    expect(api.post).toHaveBeenCalledWith(
      '/tasks/1/upload-completed',
      expect.any(FormData),
      expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } })
    );
  });

  it('deleteCompletedFile calls DELETE /tasks/:id/completed-file', async () => {
    api.delete.mockResolvedValueOnce({ data: { id: 1, hasCompletedFile: false } });
    const result = await deleteCompletedFile(1);
    expect(api.delete).toHaveBeenCalledWith('/tasks/1/completed-file');
    expect(result.hasCompletedFile).toBe(false);
  });
});
