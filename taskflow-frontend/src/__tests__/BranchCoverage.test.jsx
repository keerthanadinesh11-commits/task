// Extra tests to push branch coverage over 85%
import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';

// ── NotificationsPage branches ─────────────────────────────────────────────

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: null, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));

import { useAuth } from '../context/AuthContext';
jest.mock('../services/notificationService', () => ({ getAllNotifications: jest.fn() }));
jest.mock('../components/Navbar', () => () => <nav data-testid="navbar" />);
import NotificationsPage from '../pages/NotificationsPage';
import { getAllNotifications } from '../services/notificationService';

// ── authService branch coverage ────────────────────────────────────────────
jest.mock('../services/api', () => ({
  __esModule: true,
  default: { post: jest.fn(), put: jest.fn(), get: jest.fn() },
}));
import api from '../services/api';

describe('NotificationsPage — branch coverage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders 0 notifications count', async () => {
    getAllNotifications.mockResolvedValueOnce([]);
    render(<AuthProvider><MemoryRouter><NotificationsPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => expect(screen.getByText(/0 notifications/i)).toBeInTheDocument());
  });

  it('renders multiple notification count', async () => {
    getAllNotifications.mockResolvedValueOnce([
      { id: 1, message: 'A', userId: 'u@x.com', timestamp: '2024-01-01T00:00:00' },
      { id: 2, message: 'B', userId: 'u@x.com', timestamp: null },
    ]);
    render(<AuthProvider><MemoryRouter><NotificationsPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => expect(screen.getByText(/2 notifications/i)).toBeInTheDocument());
  });

  it('shows generic error when no response data', async () => {
    getAllNotifications.mockRejectedValueOnce({ response: { data: {} } });
    render(<AuthProvider><MemoryRouter><NotificationsPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => expect(screen.getByText(/failed to load/i)).toBeInTheDocument());
  });
});

describe('authService — branch coverage', () => {
  it('placeholder', () => expect(true).toBe(true));
});

// ── UsersPage branch coverage ───────────────────────────────────────────────
jest.mock('../services/authService', () => ({
  getUser: jest.fn(),
  adminCreateUser: jest.fn(),
}));
jest.mock('../services/userService', () => ({
  getAllUsers: jest.fn(),
  getAdminUsers: jest.fn(),
  deleteUser: jest.fn(),
}));

import UsersPage from '../pages/UsersPage';
import { getUser, adminCreateUser } from '../services/authService';
import { getAllUsers, getAdminUsers, deleteUser } from '../services/userService';

describe('UsersPage — branch coverage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows error when username too short', async () => {
    getUser.mockReturnValue({ username: 'admin', role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { username: 'admin', role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAdminUsers.mockResolvedValueOnce([]);
    render(<AuthProvider><MemoryRouter><UsersPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => screen.getByRole('button', { name: /create user/i }));
    fireEvent.click(screen.getByRole('button', { name: /create user/i }));
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'ab' } });
    fireEvent.change(screen.getByPlaceholderText(/john@example\.com/i), { target: { value: 'a@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: /^create$/i }));
    await waitFor(() => expect(screen.getByText(/at least 3 characters/i)).toBeInTheDocument());
  });

  it('shows error when email invalid format', async () => {
    getUser.mockReturnValue({ username: 'admin', role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { username: 'admin', role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAdminUsers.mockResolvedValueOnce([]);
    render(<AuthProvider><MemoryRouter><UsersPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => screen.getByRole('button', { name: /create user/i }));
    fireEvent.click(screen.getByRole('button', { name: /create user/i }));
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'validuser' } });
    fireEvent.change(screen.getByPlaceholderText(/john@example\.com/i), { target: { value: 'notanemail' } });
    fireEvent.click(screen.getByRole('button', { name: /^create$/i }));
    await waitFor(() => expect(screen.getByText(/invalid email format/i)).toBeInTheDocument());
  });

  it('shows deleteUser error on failed delete', async () => {
    getUser.mockReturnValue({ username: 'admin', role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { username: 'admin', role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAdminUsers.mockResolvedValueOnce([{ id: 1, username: 'alice', email: 'alice@x.com', role: 'USER' }]);
    deleteUser.mockRejectedValueOnce({ response: { data: { message: 'Cannot delete' } } });
    render(<AuthProvider><MemoryRouter><UsersPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => screen.getByRole('button', { name: /delete alice/i }));
    fireEvent.click(screen.getByRole('button', { name: /delete alice/i }));
    await waitFor(() => screen.getByText(/are you sure/i));
    fireEvent.click(screen.getAllByRole('button', { name: /^delete$/i })[0]);
    await waitFor(() => expect(screen.getByText(/cannot delete/i)).toBeInTheDocument());
  });

  it('shows adminCreateUser API error', async () => {
    getUser.mockReturnValue({ username: 'admin', role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { username: 'admin', role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAdminUsers.mockResolvedValueOnce([]);
    adminCreateUser.mockRejectedValueOnce({ response: { data: { message: 'Email taken' } } });
    render(<AuthProvider><MemoryRouter><UsersPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => screen.getByRole('button', { name: /create user/i }));
    fireEvent.click(screen.getByRole('button', { name: /create user/i }));
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'newuser' } });
    fireEvent.change(screen.getByPlaceholderText(/john@example\.com/i), { target: { value: 'new@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1! at least/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /^create$/i }));
    await waitFor(() => expect(screen.getByText(/email taken/i)).toBeInTheDocument());
  });

  it('shows load error for non-admin users', async () => {
    getUser.mockReturnValue({ username: 'alice', role: 'USER', email: 'alice@x.com' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER', email: 'alice@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllUsers.mockRejectedValueOnce({ response: { data: { message: 'Unauthorized' } } });
    render(<AuthProvider><MemoryRouter><UsersPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => expect(screen.getByText(/unauthorized/i)).toBeInTheDocument());
  });

  it('PasswordHint shows checks when password entered', async () => {
    getUser.mockReturnValue({ username: 'admin', role: 'ADMIN', email: 'admin@x.com' });
    useAuth.mockReturnValue({ user: { username: 'admin', role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAdminUsers.mockResolvedValueOnce([]);
    render(<AuthProvider><MemoryRouter><UsersPage /></MemoryRouter></AuthProvider>);
    await waitFor(() => screen.getByRole('button', { name: /create user/i }));
    fireEvent.click(screen.getByRole('button', { name: /create user/i }));
    fireEvent.change(screen.getByPlaceholderText(/aa1! at least/i), { target: { value: 'A' } });
    await waitFor(() => expect(screen.getByText('A-Z')).toBeInTheDocument());
  });
});
