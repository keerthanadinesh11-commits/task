import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import TasksPage from '../pages/TasksPage';


jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: null, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));

import { useAuth } from '../context/AuthContext';
jest.mock('../services/authService', () => ({
  getUser: jest.fn(),
}));
jest.mock('../services/taskService', () => ({
  getAllTasks:  jest.fn(),
  createTask:  jest.fn(),
  assignTask:  jest.fn(),
  updateTask:  jest.fn(),
}));
jest.mock('../components/Navbar', () => () => <nav data-testid="navbar" />);

import { getUser } from '../services/authService';
import { getAllTasks, updateTask } from '../services/taskService';

const TASK_ADMIN_CAN_EDIT = {
  id: 1, title: 'Bug Fix', description: 'Fix it', status: 'ASSIGNED',
  assignee: 'alice@x.com', canEdit: true,
};
const TASK_CANNOT_EDIT = {
  id: 2, title: 'Feature', description: 'New feature', status: 'PENDING',
  assignee: 'other@x.com', canEdit: false,
};

function renderTasks() {
  return render(<AuthProvider><MemoryRouter><TasksPage /></MemoryRouter></AuthProvider>);
}

describe('TasksPage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows loading spinner initially', () => {
    getUser.mockReturnValue({ role: 'USER', email: 'u@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'u@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockReturnValue(new Promise(() => {}));
    renderTasks();
    expect(screen.getByText(/loading tasks/i)).toBeInTheDocument();
  });

  it('renders tasks when loaded', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([TASK_ADMIN_CAN_EDIT, TASK_CANNOT_EDIT]);
    renderTasks();
    await waitFor(() => {
      expect(screen.getByText('Bug Fix')).toBeInTheDocument();
      expect(screen.getByText('Feature')).toBeInTheDocument();
    });
  });

  it('shows edit button only for canEdit=true tasks', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'alice@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'alice@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([TASK_ADMIN_CAN_EDIT, TASK_CANNOT_EDIT]);
    renderTasks();
    await waitFor(() => screen.getByText('Bug Fix'));
    const editBtns = screen.getAllByRole('button', { name: /edit task/i });
    expect(editBtns).toHaveLength(1);
  });

  it('hides edit button when canEdit=false', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'nobody@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'nobody@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([TASK_CANNOT_EDIT]);
    renderTasks();
    await waitFor(() => screen.getByText('Feature'));
    expect(screen.queryByRole('button', { name: /edit task/i })).not.toBeInTheDocument();
  });

  it('shows Create Task button for ADMIN', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderTasks();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create task/i })).toBeInTheDocument();
    });
  });

  it('hides Create Task button for regular USER', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'u@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'u@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderTasks();
    await waitFor(() => expect(screen.queryByRole('button', { name: /create task/i })).not.toBeInTheDocument());
  });

  it('shows Assign Task button only for ADMIN', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderTasks();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /assign task/i })).toBeInTheDocument();
    });
  });

  it('shows empty state when no tasks', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'u@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'u@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderTasks();
    await waitFor(() => {
      expect(screen.getByText(/no tasks yet/i)).toBeInTheDocument();
    });
  });

  it('shows error when tasks load fails', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'u@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'u@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockRejectedValueOnce({ response: { data: { message: 'Server error' } } });
    renderTasks();
    await waitFor(() => {
      expect(screen.getByText(/server error/i)).toBeInTheDocument();
    });
  });

  it('opens edit modal when edit button clicked', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([TASK_ADMIN_CAN_EDIT]);
    renderTasks();
    await waitFor(() => screen.getByText('Bug Fix'));
    fireEvent.click(screen.getByRole('button', { name: /edit task/i }));
    await waitFor(() => {
      expect(screen.getByText(/edit task #1/i)).toBeInTheDocument();
    });
  });

  it('does not contain backend routing labels', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'u@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'u@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderTasks();
    await waitFor(() => screen.getByText(/no tasks yet/i));
    expect(document.body.innerHTML).not.toMatch(/routed via/i);
    expect(document.body.innerHTML).not.toMatch(/task-service.*port/i);
    expect(document.body.innerHTML).not.toMatch(/port 8083/i);
  });
});
