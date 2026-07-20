import {
  saveSession,
  getToken,
  getUser,
  isAuthenticated,
  clearSession,
  logout,
} from '../services/authService';

// Mock the api module so no real HTTP calls are made
jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    put:  jest.fn(),
    get:  jest.fn(),
  },
}));

import api from '../services/api';

describe('authService — session helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('saveSession stores token and user in localStorage', () => {
    saveSession('tok123', { username: 'alice', role: 'USER' });
    expect(localStorage.getItem('tf_token')).toBe('tok123');
    expect(JSON.parse(localStorage.getItem('tf_user'))).toEqual({ username: 'alice', role: 'USER' });
  });

  it('getToken returns null when nothing is stored', () => {
    expect(getToken()).toBeNull();
  });

  it('getToken returns stored token', () => {
    localStorage.setItem('tf_token', 'mytoken');
    expect(getToken()).toBe('mytoken');
  });

  it('getUser returns null when nothing stored', () => {
    expect(getUser()).toBeNull();
  });

  it('getUser returns parsed user object', () => {
    localStorage.setItem('tf_user', JSON.stringify({ username: 'bob', role: 'ADMIN' }));
    expect(getUser()).toEqual({ username: 'bob', role: 'ADMIN' });
  });

  it('getUser returns null on malformed JSON', () => {
    localStorage.setItem('tf_user', '{bad json');
    expect(getUser()).toBeNull();
  });

  it('isAuthenticated returns false when no token', () => {
    expect(isAuthenticated()).toBe(false);
  });

  it('isAuthenticated returns true when token present', () => {
    localStorage.setItem('tf_token', 'sometoken');
    expect(isAuthenticated()).toBe(true);
  });

  it('clearSession removes token and user', () => {
    localStorage.setItem('tf_token', 'tok');
    localStorage.setItem('tf_user', JSON.stringify({ username: 'x' }));
    clearSession();
    expect(localStorage.getItem('tf_token')).toBeNull();
    expect(localStorage.getItem('tf_user')).toBeNull();
  });

  it('logout calls clearSession', () => {
    localStorage.setItem('tf_token', 'tok');
    logout();
    expect(localStorage.getItem('tf_token')).toBeNull();
  });
});

describe('authService — login()', () => {
  beforeEach(() => { localStorage.clear(); jest.clearAllMocks(); });

  it('stores session on successful login', async () => {
    api.post.mockResolvedValueOnce({
      data: { token: 'jwt', username: 'alice', role: 'USER' },
    });
    const { login } = await import('../services/authService');
    await login('alice@x.com', 'Admin123!');
    expect(localStorage.getItem('tf_token')).toBe('jwt');
  });

  it('propagates error on failed login', async () => {
    api.post.mockRejectedValueOnce({ response: { status: 401 } });
    const { login } = await import('../services/authService');
    await expect(login('bad@x.com', 'wrong')).rejects.toBeTruthy();
  });
});

describe('authService — register()', () => {
  beforeEach(() => { localStorage.clear(); jest.clearAllMocks(); });

  it('returns success message', async () => {
    api.post.mockResolvedValueOnce({ data: { message: 'User registered successfully' } });
    const { register } = await import('../services/authService');
    const msg = await register('alice', 'a@x.com', 'Admin123!');
    expect(msg).toBe('User registered successfully');
  });
});

describe('authService — adminCreateUser()', () => {
  beforeEach(() => { localStorage.clear(); jest.clearAllMocks(); });

  it('calls auth/admin/users and returns data', async () => {
    api.post.mockResolvedValueOnce({ data: { username: 'bob', role: 'USER' } });
    const { adminCreateUser } = await import('../services/authService');
    const result = await adminCreateUser({ username: 'bob', email: 'b@x.com', password: 'Admin123!', role: 'USER' });
    expect(result.username).toBe('bob');
    expect(api.post).toHaveBeenCalledWith('/auth/admin/users', expect.objectContaining({ username: 'bob' }));
  });
});
