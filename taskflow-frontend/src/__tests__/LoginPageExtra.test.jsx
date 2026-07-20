import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import { useAuth } from '../context/AuthContext';


jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: { username: 'alice', role: 'USER', email: 'alice@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));
jest.mock('../services/authService', () => ({
  login: jest.fn(),
  getUser: jest.fn(() => null),
  isAuthenticated: jest.fn(() => false),
}));
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: { from: { pathname: '/dashboard' } } }),
}));

import { login } from '../services/authService';

describe('LoginPage — extra branches', () => {
  beforeEach(() => { jest.clearAllMocks(); mockNavigate.mockClear(); useAuth.mockReturnValue({ user: { username: 'alice', role: 'USER', email: 'alice@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() }); });

  it('shows generic error for server error with error field', async () => {
    login.mockRejectedValueOnce({ response: { status: 500, data: { error: 'Internal error' } } });
    render(<AuthProvider><MemoryRouter><LoginPage /></MemoryRouter></AuthProvider>);
    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), { target: { value: 'u@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/enter your password/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(screen.getByText(/internal error/i)).toBeInTheDocument());
  });

  it('navigates after successful login', async () => {
    login.mockResolvedValueOnce({ token: 'tok', username: 'u', role: 'USER' });
    render(<AuthProvider><MemoryRouter><LoginPage /></MemoryRouter></AuthProvider>);
    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), { target: { value: 'u@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/enter your password/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
  });

  it('shows loading state during submit', async () => {
    login.mockReturnValue(new Promise(() => {}));
    render(<AuthProvider><MemoryRouter><LoginPage /></MemoryRouter></AuthProvider>);
    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), { target: { value: 'u@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/enter your password/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(screen.getByText(/authenticating/i)).toBeInTheDocument());
  });

  it('toggles show/hide password', () => {
    render(<AuthProvider><MemoryRouter><LoginPage /></MemoryRouter></AuthProvider>);
    const pwInput = screen.getByPlaceholderText(/enter your password/i);
    expect(pwInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(pwInput).toHaveAttribute('type', 'text');
  });
});
