import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Navbar from '../components/Navbar';

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: null, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));

import { useAuth } from '../context/AuthContext';

jest.mock('../services/authService', () => ({
  getUser: jest.fn(),
  logout: jest.fn(),
}));
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

import { getUser, logout } from '../services/authService';

function renderNavbar(path = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Navbar />
    </MemoryRouter>
  );
}

describe('Navbar', () => {
  beforeEach(() => { jest.clearAllMocks(); mockNavigate.mockClear(); useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER', email: 'alice@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() }); });

  it('renders brand name', () => {
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getUser.mockReturnValue({ username: 'alice', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    renderNavbar();
    expect(screen.getByText('Flow')).toBeInTheDocument();
  });

  it('renders nav links for USER', () => {
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getUser.mockReturnValue({ username: 'alice', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    renderNavbar();
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Tasks').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Users').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Notifications').length).toBeGreaterThan(0);
  });

  it('shows username in nav', () => {
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'ADMIN' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getUser.mockReturnValue({ username: 'alice', role: 'ADMIN' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'ADMIN' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    renderNavbar();
    expect(screen.getByText('alice')).toBeInTheDocument();
  });

  it('shows role badge', () => {
    useAuth.mockReturnValue({ user: { username: 'bob', role: 'MANAGER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getUser.mockReturnValue({ username: 'bob', role: 'MANAGER' });
    useAuth.mockReturnValue({ user: { username: 'bob', role: 'MANAGER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    renderNavbar();
    expect(screen.getByText('MANAGER')).toBeInTheDocument();
  });

  it('calls logoutCtx and navigates on logout click', () => {
    const mockLogoutCtx = jest.fn();
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: mockLogoutCtx });
    renderNavbar();
    fireEvent.click(screen.getAllByText(/logout/i)[0]);
    expect(mockLogoutCtx).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true });
  });

  it('marks active link based on current path', () => {
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getUser.mockReturnValue({ username: 'alice', role: 'USER' });
    useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    renderNavbar('/tasks');
    const activeLinks = document.querySelectorAll('.tf-nav-link.active');
    expect(activeLinks.length).toBeGreaterThan(0);
  });

  it('shows User as fallback when no username', () => {
    useAuth.mockReturnValue({ user: { role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    getUser.mockReturnValue({ role: 'USER' });
    useAuth.mockReturnValue({ user: { role: 'USER' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });
    renderNavbar();
    expect(screen.getByText('User')).toBeInTheDocument();
  });
});
