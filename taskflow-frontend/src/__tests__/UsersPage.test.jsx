import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import UsersPage from '../pages/UsersPage';


jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: null, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));

import { useAuth } from '../context/AuthContext';
jest.mock('../services/authService', () => ({
  getUser:         jest.fn(),
  adminCreateUser: jest.fn(),
}));
jest.mock('../services/userService', () => ({
  getAllUsers:   jest.fn(),
  getAdminUsers: jest.fn(),
  deleteUser:    jest.fn(),
}));
jest.mock('../components/Navbar', () => () => <nav data-testid="navbar" />);

import { getUser, adminCreateUser } from '../services/authService';
import { getAllUsers, getAdminUsers, deleteUser } from '../services/userService';

const ADMIN_USER  = { username: 'admin',  role: 'ADMIN',  email: 'admin@x.com' };
const NORMAL_USER = { username: 'alice',  role: 'USER',   email: 'alice@x.com' };

function renderPage() {
  return render(<AuthProvider><MemoryRouter><UsersPage /></MemoryRouter></AuthProvider>);
}

describe('UsersPage', () => {
  beforeEach(() => { jest.clearAllMocks(); useAuth.mockReturnValue({ user: { username: 'admin', role: 'ADMIN', email: 'admin@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() }); });

  it('shows Create User button for ADMIN', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create user/i })).toBeInTheDocument();
    });
  });

  it('hides Create User button for non-ADMIN', async () => {
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER', email: 'alice@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getUser.mockReturnValue(NORMAL_USER);
    useAuth.mockReturnValue({ user: NORMAL_USER, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getAllUsers.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => expect(screen.queryByRole('button', { name: /create user/i })).not.toBeInTheDocument());
  });

  it('renders users list', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([
      { id: 1, username: 'alice', email: 'alice@x.com', role: 'USER' },
    ]);
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('alice')).toBeInTheDocument();
    });
  });

  it('opens Create User modal on button click', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /create user/i }));
    fireEvent.click(screen.getByRole('button', { name: /create user/i }));
    await waitFor(() => {
      expect(screen.getByText(/create user/i, { selector: 'h3' })).toBeInTheDocument();
    });
  });

  it('shows password validation error when weak password used', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /create user/i }));
    fireEvent.click(screen.getByRole('button', { name: /create user/i }));
    await waitFor(() => screen.getByText(/create user/i, { selector: 'h3' }));

    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'newuser' } });
    fireEvent.change(screen.getByPlaceholderText(/john@example\.com/i), { target: { value: 'new@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1! at least/i), { target: { value: 'weakpass' } });
    fireEvent.click(screen.getByRole('button', { name: /^create$/i }));

    await waitFor(() => {
      expect(screen.getByText(/uppercase/i)).toBeInTheDocument();
    });
  });

  it('calls adminCreateUser (not POST /users) on valid submit', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValue([]);
    adminCreateUser.mockResolvedValueOnce({ username: 'newuser', role: 'USER' });
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /create user/i }));
    fireEvent.click(screen.getByRole('button', { name: /create user/i }));
    await waitFor(() => screen.getByText(/create user/i, { selector: 'h3' }));

    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'newuser' } });
    fireEvent.change(screen.getByPlaceholderText(/john@example\.com/i), { target: { value: 'new@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1! at least/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /^create$/i }));

    await waitFor(() => {
      expect(adminCreateUser).toHaveBeenCalledWith(expect.objectContaining({
        username: 'newuser',
        email: 'new@x.com',
        password: 'Admin123!',
      }));
    });
  });

  // ─── Delete feature tests ─────────────────────────────────────────────────

  it('shows Delete button for each non-self user when logged in as ADMIN', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([
      { id: 1, username: 'alice', email: 'alice@x.com', role: 'USER' },
      { id: 2, username: 'bob',   email: 'bob@x.com',   role: 'MANAGER' },
    ]);
    renderPage();
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /delete/i })).toHaveLength(2);
    });
  });

  it('hides Delete button for non-ADMIN users', async () => {
    getUser.mockReturnValue(NORMAL_USER);
    getAllUsers.mockResolvedValueOnce([
      { id: 1, username: 'admin', email: 'admin@x.com', role: 'ADMIN' },
    ]);
    renderPage();
    await waitFor(() => expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument());
  });

  it('does not show Delete button for the currently logged-in ADMIN user row', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([
      { id: 99, username: 'admin', email: 'admin@x.com', role: 'ADMIN' },
      { id: 1,  username: 'alice', email: 'alice@x.com', role: 'USER' },
    ]);
    renderPage();
    await waitFor(() => {
      // Only alice's row has a delete button; admin's own row does not
      expect(screen.getAllByRole('button', { name: /delete/i })).toHaveLength(1);
    });
  });

  it('shows confirmation modal when Delete button is clicked', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([
      { id: 1, username: 'alice', email: 'alice@x.com', role: 'USER' },
    ]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /delete alice/i }));
    fireEvent.click(screen.getByRole('button', { name: /delete alice/i }));
    await waitFor(() => {
      expect(screen.getByText(/are you sure you want to delete/i)).toBeInTheDocument();
      expect(screen.getAllByText('alice').length).toBeGreaterThan(0);
    });
  });

  it('calls deleteUser and removes user from list on confirmation', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([
      { id: 1, username: 'alice', email: 'alice@x.com', role: 'USER' },
    ]);
    deleteUser.mockResolvedValueOnce({ message: 'User deleted successfully' });
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /delete alice/i }));
    fireEvent.click(screen.getByRole('button', { name: /delete alice/i }));
    await waitFor(() => screen.getByText(/are you sure/i));
    // Click the confirm Delete button inside the modal
    const confirmBtn = screen.getAllByRole('button', { name: /^delete$/i })[0];
    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(deleteUser).toHaveBeenCalledWith(1);
      expect(screen.queryByText('alice')).not.toBeInTheDocument();
    });
  });

  it('cancels deletion when Cancel is clicked in confirmation modal', async () => {
    getUser.mockReturnValue(ADMIN_USER);
    getAdminUsers.mockResolvedValueOnce([
      { id: 1, username: 'alice', email: 'alice@x.com', role: 'USER' },
    ]);
    renderPage();
    await waitFor(() => screen.getByRole('button', { name: /delete alice/i }));
    fireEvent.click(screen.getByRole('button', { name: /delete alice/i }));
    await waitFor(() => screen.getByText(/are you sure/i));
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    await waitFor(() => {
      expect(screen.queryByText(/are you sure/i)).not.toBeInTheDocument();
      expect(deleteUser).not.toHaveBeenCalled();
      expect(screen.getByText('alice')).toBeInTheDocument();
    });
  });
});
