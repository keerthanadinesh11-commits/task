import { getAllUsers, getAdminUsers, deleteUser } from '../services/userService';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), delete: jest.fn() },
}));
import api from '../services/api';

describe('userService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('getAllUsers calls GET /users', async () => {
    api.get.mockResolvedValueOnce({ data: [{ id: 1, username: 'alice' }] });
    const result = await getAllUsers();
    expect(api.get).toHaveBeenCalledWith('/users');
    expect(result[0].username).toBe('alice');
  });

  it('getAdminUsers calls GET /users/all-users', async () => {
    api.get.mockResolvedValueOnce({ data: [{ id: 1, username: 'admin', role: 'ADMIN' }] });
    const result = await getAdminUsers();
    expect(api.get).toHaveBeenCalledWith('/users/all-users');
    expect(result[0].role).toBe('ADMIN');
  });

  it('deleteUser calls DELETE /users/:id', async () => {
    api.delete.mockResolvedValueOnce({ data: { message: 'Deleted' } });
    const result = await deleteUser(5);
    expect(api.delete).toHaveBeenCalledWith('/users/5');
    expect(result.message).toBe('Deleted');
  });
});
