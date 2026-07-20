import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import VerifyOtpPage from '../pages/VerifyOtpPage';

jest.mock('../services/authService', () => ({ verifyOtp: jest.fn() }));
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: { email: 'alice@x.com' } }),
}));

import { verifyOtp } from '../services/authService';

function renderPage() { return render(<MemoryRouter><VerifyOtpPage /></MemoryRouter>); }

describe('VerifyOtpPage', () => {
  beforeEach(() => { jest.clearAllMocks(); mockNavigate.mockClear(); });

  it('renders email and OTP inputs', () => {
    renderPage();
    expect(screen.getByPlaceholderText(/you@example\.com/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/6-digit otp/i)).toBeInTheDocument();
  });

  it('pre-fills email from location state', () => {
    renderPage();
    expect(screen.getByPlaceholderText(/you@example\.com/i)).toHaveValue('alice@x.com');
  });

  it('shows error when email empty', async () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/you@example\.com/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    await waitFor(() => expect(screen.getByText(/email address is required/i)).toBeInTheDocument());
  });

  it('shows error when OTP empty', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    await waitFor(() => expect(screen.getByText(/otp is required/i)).toBeInTheDocument());
  });

  it('shows error when OTP not 6 digits', async () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/6-digit otp/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    await waitFor(() => expect(screen.getByText(/otp must be 6 digits/i)).toBeInTheDocument());
  });

  it('calls verifyOtp and navigates on success', async () => {
    verifyOtp.mockResolvedValueOnce('OK');
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/6-digit otp/i), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    await waitFor(() => {
      expect(verifyOtp).toHaveBeenCalledWith('alice@x.com', '123456');
      expect(mockNavigate).toHaveBeenCalledWith('/reset-password', expect.objectContaining({ state: { email: 'alice@x.com', otp: '123456' } }));
    });
  });

  it('shows network error', async () => {
    verifyOtp.mockRejectedValueOnce({ message: 'Network Error' });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/6-digit otp/i), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    await waitFor(() => expect(screen.getByText(/cannot reach the server/i)).toBeInTheDocument());
  });

  it('shows server error', async () => {
    verifyOtp.mockRejectedValueOnce({ response: { data: { message: 'Invalid OTP' } } });
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/6-digit otp/i), { target: { value: '999999' } });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    await waitFor(() => expect(screen.getByText(/invalid otp/i)).toBeInTheDocument());
  });

  it('has request new OTP link', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /request a new otp/i })).toBeInTheDocument();
  });
});
