import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import RegisterPage from '../pages/RegisterPage';

jest.mock('../services/authService', () => ({
  register: jest.fn(),
}));

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

import { register } from '../services/authService';

function renderRegister() {
  return render(
    <MemoryRouter>
      <RegisterPage />
    </MemoryRouter>
  );
}

describe('RegisterPage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders all form fields', () => {
    renderRegister();
    expect(screen.getByPlaceholderText(/johndoe/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/you@example\.com/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/aa1!/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/re-enter/i)).toBeInTheDocument();
  });

  it('shows error when fields are empty', async () => {
    renderRegister();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText(/all fields are required/i)).toBeInTheDocument();
    });
  });

  it('shows error when username is too short', async () => {
    renderRegister();
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'ab' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'a@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/re-enter/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText(/at least 3 characters/i)).toBeInTheDocument();
    });
  });

  it('shows error when password policy is not met', async () => {
    renderRegister();
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'alice' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'a@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'weakpass' } });
    fireEvent.change(screen.getByPlaceholderText(/re-enter/i), { target: { value: 'weakpass' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText(/uppercase/i)).toBeInTheDocument();
    });
  });

  it('shows error when passwords do not match', async () => {
    renderRegister();
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'alice' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'a@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/re-enter/i), { target: { value: 'Admin999!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it('calls register with correct args on valid form', async () => {
    register.mockResolvedValueOnce('User registered successfully');
    renderRegister();
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'alice' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'alice@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/re-enter/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(register).toHaveBeenCalledWith('alice', 'alice@x.com', 'Admin123!');
    });
  });

  it('shows success message after registration', async () => {
    register.mockResolvedValueOnce('User registered successfully');
    renderRegister();
    fireEvent.change(screen.getByPlaceholderText(/johndoe/i), { target: { value: 'alice' } });
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'alice@x.com' } });
    fireEvent.change(screen.getByPlaceholderText(/aa1!/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/re-enter/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText(/user registered successfully/i)).toBeInTheDocument();
    });
  });
});
