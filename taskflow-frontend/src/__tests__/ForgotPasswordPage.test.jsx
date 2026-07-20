import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';

jest.mock('../services/authService', () => ({ forgotPassword: jest.fn() }));
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({ ...jest.requireActual('react-router-dom'), useNavigate: () => mockNavigate }));

import { forgotPassword } from '../services/authService';

function renderPage() { return render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>); }

describe('ForgotPasswordPage', () => {
  beforeEach(() => { jest.clearAllMocks(); mockNavigate.mockClear(); });

  it('renders email input and Send OTP button', () => {
    renderPage();
    expect(screen.getByPlaceholderText(/you@example\.com/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send otp/i })).toBeInTheDocument();
  });

  it('shows error when email empty', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    await waitFor(() => expect(screen.getByText(/email address is required/i)).toBeInTheDocument());
  });

  it('calls forgotPassword and navigates on success', async () => {
    forgotPassword.mockResolvedValueOnce('OTP generated');
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'alice@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    await waitFor(() => {
      expect(forgotPassword).toHaveBeenCalledWith('alice@x.com');
      expect(mockNavigate).toHaveBeenCalledWith('/verify-otp', expect.objectContaining({ state: { email: 'alice@x.com' } }));
    });
  });

  it('shows network error', async () => {
    forgotPassword.mockRejectedValueOnce({ message: 'Network Error' });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'a@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    await waitFor(() => expect(screen.getByText(/cannot reach the server/i)).toBeInTheDocument());
  });

  it('shows server error message', async () => {
    forgotPassword.mockRejectedValueOnce({ response: { data: { message: 'User not found' } } });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'x@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    await waitFor(() => expect(screen.getByText(/user not found/i)).toBeInTheDocument());
  });

  it('shows generic error for unknown failures', async () => {
    forgotPassword.mockRejectedValueOnce(new Error('Unknown'));
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: 'x@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    await waitFor(() => expect(screen.getByText(/failed to generate otp/i)).toBeInTheDocument());
  });

  it('has sign in link', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
  });
});
