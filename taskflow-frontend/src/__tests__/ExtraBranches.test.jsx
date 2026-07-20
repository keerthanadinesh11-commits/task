// Extra branch tests for RegisterPage only (LoginPage mocks handled in LoginPage.test.jsx)
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';


jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: { username: 'alice', role: 'USER', email: 'alice@x.com' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));
jest.mock('../services/authService', () => ({ register: jest.fn() }));
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

import RegisterPage from '../pages/RegisterPage';
import { register } from '../services/authService';

describe('RegisterPage — extra branches', () => {
  beforeEach(() => { jest.clearAllMocks(); mockNavigate.mockClear(); });

  it('shows error on server failure', async () => {
    register.mockRejectedValueOnce({ response: { data: { message: 'Email already exists' } } });
    render(<AuthProvider><MemoryRouter><RegisterPage /></MemoryRouter></AuthProvider>);
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'alice' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'alice@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/re-enter/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(screen.getByText(/email already exists/i)).toBeInTheDocument());
  });

  it('shows password hint when typing', () => {
    render(<AuthProvider><MemoryRouter><RegisterPage /></MemoryRouter></AuthProvider>);
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'A' } });
    expect(screen.getByText('A-Z')).toBeInTheDocument();
  });

  it('navigates to login after registration', async () => {
    jest.useFakeTimers();
    register.mockResolvedValueOnce('User registered successfully');
    render(<AuthProvider><MemoryRouter><RegisterPage /></MemoryRouter></AuthProvider>);
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'alice' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'alice@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/re-enter/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => screen.getByText(/user registered successfully/i));
    jest.advanceTimersByTime(2000);
    expect(mockNavigate).toHaveBeenCalledWith('/login');
    jest.useRealTimers();
  });

  it('shows generic fallback error when no response', async () => {
    register.mockRejectedValueOnce(new Error('Unknown'));
    render(<AuthProvider><MemoryRouter><RegisterPage /></MemoryRouter></AuthProvider>);
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'alice' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'alice@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/re-enter/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => expect(screen.getByText(/registration failed/i)).toBeInTheDocument());
  });
});
