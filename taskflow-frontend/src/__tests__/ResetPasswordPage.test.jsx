import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ResetPasswordPage from '../pages/ResetPasswordPage';

jest.mock('../services/authService', () => ({ resetPassword: jest.fn() }));
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: { email: 'alice@x.com', otp: '123456' } }),
}));

import { resetPassword } from '../services/authService';

function renderPage() { return render(<MemoryRouter><ResetPasswordPage /></MemoryRouter>); }

describe('ResetPasswordPage', () => {
  beforeEach(() => { jest.clearAllMocks(); mockNavigate.mockClear(); jest.useFakeTimers(); });
  afterEach(() => jest.useRealTimers());

  it('renders password inputs and Reset button', () => {
    renderPage();
    expect(screen.getByPlaceholderText(/min 6 chars/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/repeat your new password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reset password/i })).toBeInTheDocument();
  });

  it('shows error when new password empty', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    await waitFor(() => expect(screen.getByText(/new password is required/i)).toBeInTheDocument());
  });

  it('shows error when passwords do not match', async () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/min 6 chars/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/repeat your new password/i), { target: { value: 'Other123!' } });
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    await waitFor(() => expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument());
  });

  it('calls resetPassword and shows success on valid submit', async () => {
    resetPassword.mockResolvedValueOnce('OK');
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/min 6 chars/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/repeat your new password/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    await waitFor(() => {
      expect(resetPassword).toHaveBeenCalledWith('alice@x.com', '123456', 'Admin123!');
      expect(screen.getByText(/password reset successfully/i)).toBeInTheDocument();
    });
  });

  it('navigates to /login after success', async () => {
    resetPassword.mockResolvedValueOnce('OK');
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/min 6 chars/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/repeat your new password/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    await waitFor(() => screen.getByText(/password reset successfully/i));
    jest.advanceTimersByTime(2000);
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('shows network error', async () => {
    resetPassword.mockRejectedValueOnce({ message: 'Network Error' });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/min 6 chars/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/repeat your new password/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    await waitFor(() => expect(screen.getByText(/cannot reach the server/i)).toBeInTheDocument());
  });

  it('shows server error', async () => {
    resetPassword.mockRejectedValueOnce({ response: { data: { error: 'Invalid OTP' } } });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/min 6 chars/i), { target: { value: 'Admin123!' } });
    fireEvent.change(screen.getByPlaceholderText(/repeat your new password/i), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    await waitFor(() => expect(screen.getByText(/invalid otp/i)).toBeInTheDocument());
  });

  it('toggles password visibility', () => {
    renderPage();
    const input = screen.getByPlaceholderText(/min 6 chars/i);
    expect(input).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(input).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: /hide password/i }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('has back to sign in link', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /back to sign in/i })).toBeInTheDocument();
  });
});
