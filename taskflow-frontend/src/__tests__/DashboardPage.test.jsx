import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import DashboardPage from '../pages/DashboardPage';


jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: null, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));

import { useAuth } from '../context/AuthContext';
jest.mock('../services/authService', () => ({ getUser: jest.fn() }));
jest.mock('../services/taskService', () => ({ getAllTasks: jest.fn() }));
jest.mock('../services/userService', () => ({ getAllUsers: jest.fn() }));
jest.mock('../services/notificationService', () => ({ getAllNotifications: jest.fn() }));
jest.mock('../components/Navbar', () => () => <nav data-testid="navbar" />);

import { getUser } from '../services/authService';
import { getAllTasks } from '../services/taskService';
import { getAllUsers } from '../services/userService';
import { getAllNotifications } from '../services/notificationService';

function renderPage() { return render(<AuthProvider><MemoryRouter><DashboardPage /></MemoryRouter></AuthProvider>); }

describe('DashboardPage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders navbar', () => {
    getUser.mockReturnValue({ username: 'alice', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockReturnValue(new Promise(() => {}));
    getAllUsers.mockReturnValue(new Promise(() => {}));
    getAllNotifications.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByTestId('navbar')).toBeInTheDocument();
  });

  it('shows loading ellipsis initially', () => {
    getUser.mockReturnValue({ username: 'alice', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockReturnValue(new Promise(() => {}));
    getAllUsers.mockReturnValue(new Promise(() => {}));
    getAllNotifications.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getAllByText('…').length).toBeGreaterThan(0);
  });

  it('shows stats after loading', async () => {
    getUser.mockReturnValue({ username: 'alice', role: 'ADMIN' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'ADMIN' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([{ id: 1 }, { id: 2 }]);
    getAllUsers.mockResolvedValueOnce([{ id: 1 }]);
    getAllNotifications.mockResolvedValueOnce([{ id: 1 }]);
    renderPage();
    await waitFor(() => expect(screen.getByText('2')).toBeInTheDocument());
  });

  it('shows username', () => {
    getUser.mockReturnValue({ username: 'alice', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    getAllUsers.mockResolvedValueOnce([]);
    getAllNotifications.mockResolvedValueOnce([]);
    renderPage();
    expect(screen.getByText('alice')).toBeInTheDocument();
  });

  it('shows stat cards', async () => {
    getUser.mockReturnValue({ username: 'u', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'u', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    getAllUsers.mockResolvedValueOnce([]);
    getAllNotifications.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => {
      expect(screen.getAllByText('Tasks').length).toBeGreaterThan(0);

      expect(screen.getAllByText('Users').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Notifications').length).toBeGreaterThan(0);
    });
  });

  it('shows Create Task for MANAGER', async () => {
    getUser.mockReturnValue({ username: 'mgr', role: 'MANAGER' });
    useAuth.mockReturnValue({ user: { username: 'mgr', role: 'MANAGER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    getAllUsers.mockResolvedValueOnce([]);
    getAllNotifications.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => expect(screen.getByText(/create task/i)).toBeInTheDocument());
  });

  it('shows Manage Users for ADMIN', async () => {
    getUser.mockReturnValue({ username: 'admin', role: 'ADMIN' });
    useAuth.mockReturnValue({ user: { username: 'admin', role: 'ADMIN' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    getAllUsers.mockResolvedValueOnce([]);
    getAllNotifications.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => expect(screen.getByText(/manage users/i)).toBeInTheDocument());
  });

  it('hides Manage Users for USER', async () => {
    getUser.mockReturnValue({ username: 'u', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'u', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    getAllUsers.mockResolvedValueOnce([]);
    getAllNotifications.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => expect(screen.queryByText(/manage users/i)).not.toBeInTheDocument());
  });

  it('shows dashes on failed API', async () => {
    getUser.mockReturnValue({ username: 'u', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'u', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockRejectedValueOnce(new Error('fail'));
    getAllUsers.mockRejectedValueOnce(new Error('fail'));
    getAllNotifications.mockRejectedValueOnce(new Error('fail'));
    renderPage();
    await waitFor(() => expect(screen.getAllByText('—').length).toBeGreaterThan(0));
  });
});
