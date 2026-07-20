import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import NotificationsPage from '../pages/NotificationsPage';


jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: null, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));
jest.mock('../services/notificationService', () => ({
  getAllNotifications: jest.fn(),
}));
jest.mock('../components/Navbar', () => () => <nav data-testid="navbar" />);

import { getAllNotifications } from '../services/notificationService';

function renderPage() {
  return render(<AuthProvider><MemoryRouter><NotificationsPage /></MemoryRouter></AuthProvider>);
}

describe('NotificationsPage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows loading state initially', () => {
    getAllNotifications.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByText(/loading notifications/i)).toBeInTheDocument();
  });

  it('renders notifications when loaded', async () => {
    getAllNotifications.mockResolvedValueOnce([
      { id: 1, message: 'Task assigned to alice@x.com', userId: 'alice@x.com', timestamp: '2024-01-01T10:00:00' },
      { id: 2, message: 'Task completed', userId: 'bob@x.com', timestamp: '2024-01-02T12:00:00' },
    ]);
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Task assigned to alice@x.com')).toBeInTheDocument();
      expect(screen.getByText('Task completed')).toBeInTheDocument();
    });
  });

  it('shows empty state when no notifications', async () => {
    getAllNotifications.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/no notifications yet/i)).toBeInTheDocument();
    });
  });

  it('shows error message on load failure', async () => {
    getAllNotifications.mockRejectedValueOnce({ response: { data: { message: 'Failed' } } });
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/failed/i)).toBeInTheDocument();
    });
  });

  it('shows notification count in header', async () => {
    getAllNotifications.mockResolvedValueOnce([
      { id: 1, message: 'n1', userId: 'u@x.com', timestamp: null },
    ]);
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/1 notification/)).toBeInTheDocument();
    });
  });

  it('does not contain backend routing labels', async () => {
    getAllNotifications.mockResolvedValueOnce([]);
    renderPage();
    await waitFor(() => screen.getByText(/no notifications yet/i));
    expect(document.body.innerHTML).not.toMatch(/notification-service.*port/i);
    expect(document.body.innerHTML).not.toMatch(/port 8084/i);
  });
});
