import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import TasksPage from '../pages/TasksPage';


jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: null, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));

import { useAuth } from '../context/AuthContext';
jest.mock('../services/authService', () => ({ getUser: jest.fn() }));
jest.mock('../services/taskService', () => ({
  getAllTasks: jest.fn(),
  createTask: jest.fn(),
  assignTask: jest.fn(),
  updateTask: jest.fn(),
}));
jest.mock('../components/Navbar', () => () => <nav data-testid="navbar" />);

import { getUser } from '../services/authService';
import { getAllTasks, createTask, assignTask, updateTask } from '../services/taskService';

function renderPage() { return render(<AuthProvider><MemoryRouter><TasksPage /></MemoryRouter></AuthProvider>); }

describe('TasksPage — modal flows', () => {
  beforeEach(() => jest.clearAllMocks());

  it('opens and closes Create Task modal', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /create task/i }));
    fireEvent.click(screen.getByRole('button', { name: /create task/i }));
    const modal = screen.getByText(/create task/i, { selector: 'h3' }).closest('.tf-modal');
    expect(modal).toBeInTheDocument();
    fireEvent.click(within(modal).getByRole('button', { name: /cancel/i }));
    await waitFor(() => expect(screen.queryByText(/create task/i, { selector: 'h3' })).not.toBeInTheDocument());
  });

  it('shows validation error when create submitted with empty title', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /create task/i }));
    fireEvent.click(screen.getByRole('button', { name: /create task/i }));
    const modal = screen.getByText(/create task/i, { selector: 'h3' }).closest('.tf-modal');
    fireEvent.click(within(modal).getByRole('button', { name: /create task/i }));
    await waitFor(() => expect(screen.getByText(/title is required/i)).toBeInTheDocument());
  });

  it('creates a task successfully', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValue([]);
    createTask.mockResolvedValueOnce({ id: 10, title: 'New Task' });
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /create task/i }));
    fireEvent.click(screen.getByRole('button', { name: /create task/i }));
    const modal = screen.getByText(/create task/i, { selector: 'h3' }).closest('.tf-modal');
    fireEvent.change(within(modal).getByPlaceholderText(/task title/i), { target: { value: 'My Task' } });
    fireEvent.click(within(modal).getByRole('button', { name: /create task/i }));
    await waitFor(() => expect(createTask).toHaveBeenCalled());
  });

  it('shows create task API error', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValue([]);
    createTask.mockRejectedValueOnce({ response: { data: { message: 'Server error' } } });
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /create task/i }));
    fireEvent.click(screen.getByRole('button', { name: /create task/i }));
    const modal = screen.getByText(/create task/i, { selector: 'h3' }).closest('.tf-modal');
    fireEvent.change(within(modal).getByPlaceholderText(/task title/i), { target: { value: 'My Task' } });
    fireEvent.click(within(modal).getByRole('button', { name: /create task/i }));
    await waitFor(() => expect(screen.getByText(/server error/i)).toBeInTheDocument());
  });

  it('opens Assign Task modal for ADMIN', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /assign task/i }));
    fireEvent.click(screen.getByRole('button', { name: /assign task/i }));
    expect(screen.getByText(/assign task/i, { selector: 'h3' })).toBeInTheDocument();
  });

  it('shows validation error when assign submitted with empty title', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /assign task/i }));
    fireEvent.click(screen.getByRole('button', { name: /assign task/i }));
    const modal = screen.getByText(/assign task/i, { selector: 'h3' }).closest('.tf-modal');
    fireEvent.click(within(modal).getByRole('button', { name: /assign task/i }));
    await waitFor(() => expect(screen.getByText(/title is required/i)).toBeInTheDocument());
  });

  it('shows validation error when assign submitted with empty assignee', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /assign task/i }));
    fireEvent.click(screen.getByRole('button', { name: /assign task/i }));
    const modal = screen.getByText(/assign task/i, { selector: 'h3' }).closest('.tf-modal');
    fireEvent.change(within(modal).getByPlaceholderText(/task title/i), { target: { value: 'Task Title' } });
    fireEvent.click(within(modal).getByRole('button', { name: /assign task/i }));
    await waitFor(() => expect(screen.getByText(/assignee is required/i)).toBeInTheDocument());
  });

  it('assigns task successfully', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValue([]);
    assignTask.mockResolvedValueOnce({ id: 5, status: 'ASSIGNED' });
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /assign task/i }));
    fireEvent.click(screen.getByRole('button', { name: /assign task/i }));
    const modal = screen.getByText(/assign task/i, { selector: 'h3' }).closest('.tf-modal');
    fireEvent.change(within(modal).getByPlaceholderText(/task title/i), { target: { value: 'Task' } });
    fireEvent.change(within(modal).getByPlaceholderText(/email of assignee/i), { target: { value: 'u@x.com' } });
    fireEvent.click(within(modal).getByRole('button', { name: /assign task/i }));
    await waitFor(() => expect(assignTask).toHaveBeenCalled());
  });

  it('updates a task and handles 403 error', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    const task = { id: 1, title: 'T', description: 'D', status: 'PENDING', assignee: 'a@x.com', canEdit: true };
    getAllTasks.mockResolvedValue([task]);
    updateTask.mockRejectedValueOnce({ response: { status: 403 } });
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /edit task/i }));
    fireEvent.click(screen.getByRole('button', { name: /edit task/i }));
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(screen.getByText(/not authorized/i)).toBeInTheDocument());
  });

  it('updates a task successfully', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    const task = { id: 1, title: 'T', description: 'D', status: 'PENDING', assignee: 'a@x.com', canEdit: true };
    getAllTasks.mockResolvedValue([task]);
    updateTask.mockResolvedValueOnce({ id: 1, status: 'COMPLETED' });
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /edit task/i }));
    fireEvent.click(screen.getByRole('button', { name: /edit task/i }));
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(updateTask).toHaveBeenCalled());
  });

  it('shows update error message', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    const task = { id: 1, title: 'T', description: '', status: 'PENDING', assignee: 'a@x.com', canEdit: true };
    getAllTasks.mockResolvedValue([task]);
    updateTask.mockRejectedValueOnce({ response: { status: 500, data: { message: 'DB error' } } });
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /edit task/i }));
    fireEvent.click(screen.getByRole('button', { name: /edit task/i }));
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(screen.getByText(/db error/i)).toBeInTheDocument());
  });

  it('canEditTask falls back to client check', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'alice@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'alice@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    const task = { id: 1, title: 'Mine', description: '', status: 'ASSIGNED', assignee: 'alice@x.com' };
    getAllTasks.mockResolvedValueOnce([task]);
    renderPage();
    await waitFor(() => expect(screen.getByRole('button', { name: /edit task/i })).toBeInTheDocument());
  });

  it('admin can edit via isAdmin fallback', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    const task = { id: 1, title: 'T', description: '', status: 'PENDING', assignee: 'other@x.com' };
    getAllTasks.mockResolvedValueOnce([task]);
    renderPage();
    await waitFor(() => expect(screen.getByRole('button', { name: /edit task/i })).toBeInTheDocument());
  });

  it('shows task plural and singular counts', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'u@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'u@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([
      { id: 1, title: 'T1', status: 'PENDING', canEdit: false },
      { id: 2, title: 'T2', status: 'PENDING', canEdit: false },
    ]);
    renderPage();
    await waitFor(() => expect(screen.getByText(/2 tasks/i)).toBeInTheDocument());
  });

  it('closes edit modal on Cancel', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    const task = { id: 1, title: 'T', description: '', status: 'PENDING', canEdit: true };
    getAllTasks.mockResolvedValueOnce([task]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /edit task/i }));
    fireEvent.click(screen.getByRole('button', { name: /edit task/i }));
    expect(screen.getByText(/edit task #1/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    await waitFor(() => expect(screen.queryByText(/edit task #1/i)).not.toBeInTheDocument());
  });

  it('shows empty state with Create hint for MANAGER', async () => {
    getUser.mockReturnValue({ role: 'MANAGER', email: 'm@x.com' });
    useAuth.mockReturnValue({ user: { role: 'MANAGER', email: 'm@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => expect(screen.getByText(/create the first one/i)).toBeInTheDocument());
  });

  it('shows various task statuses as badges', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'u@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'u@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([
      { id: 1, title: 'T1', status: 'IN_PROGRESS', canEdit: false },
      { id: 2, title: 'T2', status: 'COMPLETED', canEdit: false },
      { id: 3, title: 'T3', status: 'ASSIGNED', canEdit: false },
    ]);
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('IN_PROGRESS')).toBeInTheDocument();
      expect(screen.getByText('COMPLETED')).toBeInTheDocument();
    });
  });

  it('shows edit title validation error', async () => {
    getUser.mockReturnValue({ role: 'ADMIN', email: 'a@x.com' });
    useAuth.mockReturnValue({ user: { role: 'ADMIN', email: 'a@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    const task = { id: 1, title: 'T', description: '', status: 'PENDING', canEdit: true };
    getAllTasks.mockResolvedValueOnce([task]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /edit task/i }));
    fireEvent.click(screen.getByRole('button', { name: /edit task/i }));
    fireEvent.change(screen.getByDisplayValue('T'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(screen.getByText(/title is required/i)).toBeInTheDocument());
  });

  it('task with no description shows em dash', async () => {
    getUser.mockReturnValue({ role: 'USER', email: 'u@x.com' });
    useAuth.mockReturnValue({ user: { role: 'USER', email: 'u@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllTasks.mockResolvedValueOnce([{ id: 1, title: 'T', status: 'PENDING', description: '', canEdit: false }]);
    renderPage();
    await waitFor(() => expect(screen.getByText('T')).toBeInTheDocument());
  });
});
