jest.mock('../services/api', () => ({
  __esModule: true,
  default: { post: jest.fn(), put: jest.fn(), get: jest.fn() },
}));
import api from '../services/api';

describe('authService — forgotPassword/verifyOtp/resetPassword/changePassword', () => {
  beforeEach(() => { localStorage.clear(); jest.clearAllMocks(); });

  it('forgotPassword calls POST /auth/forgot-password', async () => {
    api.post.mockResolvedValueOnce({ data: { message: 'OTP sent' } });
    const { forgotPassword } = await import('../services/authService');
    const result = await forgotPassword('alice@x.com');
    expect(api.post).toHaveBeenCalledWith('/auth/forgot-password', { email: 'alice@x.com' });
    expect(result).toBe('OTP sent');
  });

  it('verifyOtp calls POST /auth/verify-otp', async () => {
    api.post.mockResolvedValueOnce({ data: { message: 'Valid OTP' } });
    const { verifyOtp } = await import('../services/authService');
    const result = await verifyOtp('a@x.com', '123456');
    expect(api.post).toHaveBeenCalledWith('/auth/verify-otp', { email: 'a@x.com', otp: '123456' });
    expect(result).toBe('Valid OTP');
  });

  it('resetPassword calls POST /auth/reset-password', async () => {
    api.post.mockResolvedValueOnce({ data: { message: 'Password reset' } });
    const { resetPassword } = await import('../services/authService');
    const result = await resetPassword('a@x.com', '123456', 'NewPass1!');
    expect(api.post).toHaveBeenCalledWith('/auth/reset-password', { email: 'a@x.com', otp: '123456', newPassword: 'NewPass1!' });
    expect(result).toBe('Password reset');
  });

  it('changePassword calls PUT /auth/password', async () => {
    api.put.mockResolvedValueOnce({ data: { message: 'Updated' } });
    const { changePassword } = await import('../services/authService');
    const result = await changePassword('old', 'NewPass1!');
    expect(api.put).toHaveBeenCalledWith('/auth/password', { currentPassword: 'old', newPassword: 'NewPass1!' });
    expect(result).toBe('Updated');
  });

  it('register returns default message when none in response', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const { register } = await import('../services/authService');
    const msg = await register('u', 'u@x.com', 'Pass1!');
    expect(msg).toBe('User registered successfully');
  });
});
