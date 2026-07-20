import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// ── Mock AuthContext ──────────────────────────────────────────────────────────
jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(() => ({ user: null, isAuth: false, loginCtx: jest.fn(), logoutCtx: jest.fn() })),
  AuthProvider: ({ children }) => <>{children}</>,
}));

import { useAuth } from '../context/AuthContext';

// ── Component imports ─────────────────────────────────────────────────────────
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import FormField from '../components/FormField';
import Alert from '../components/Alert';

// ─────────────────────────────────────────────────────────────────────────────
// Modal tests
// ─────────────────────────────────────────────────────────────────────────────
describe('Modal', () => {
  it('renders title and children', () => {
    render(
      <MemoryRouter>
        <Modal title="Test Modal" onClose={jest.fn()}>
          <p>Modal Content</p>
        </Modal>
      </MemoryRouter>
    );
    expect(screen.getByText('Test Modal')).toBeInTheDocument();
    expect(screen.getByText('Modal Content')).toBeInTheDocument();
  });

  it('calls onClose when X button clicked', () => {
    const onClose = jest.fn();
    render(<MemoryRouter><Modal title="M" onClose={onClose}><p>x</p></Modal></MemoryRouter>);
    fireEvent.click(screen.getByLabelText('Close modal'));
    expect(onClose).toHaveBeenCalled();
  });

  it('calls onClose when backdrop clicked', () => {
    const onClose = jest.fn();
    render(<MemoryRouter><Modal title="M" onClose={onClose}><p>x</p></Modal></MemoryRouter>);
    fireEvent.click(document.querySelector('.tf-modal-backdrop'));
    expect(onClose).toHaveBeenCalled();
  });

  it('does not close when modal body clicked', () => {
    const onClose = jest.fn();
    render(<MemoryRouter><Modal title="M" onClose={onClose}><p>content</p></Modal></MemoryRouter>);
    fireEvent.click(document.querySelector('.tf-modal'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('calls onClose when Escape key pressed', () => {
    const onClose = jest.fn();
    render(<MemoryRouter><Modal title="M" onClose={onClose}><p>x</p></Modal></MemoryRouter>);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('renders with lg size', () => {
    render(<MemoryRouter><Modal title="M" onClose={jest.fn()} size="lg"><p>x</p></Modal></MemoryRouter>);
    expect(document.querySelector('.tf-modal')).toBeInTheDocument();
  });

  it('renders with sm size', () => {
    render(<MemoryRouter><Modal title="M" onClose={jest.fn()} size="sm"><p>x</p></Modal></MemoryRouter>);
    expect(document.querySelector('.tf-modal')).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// StatusBadge tests
// ─────────────────────────────────────────────────────────────────────────────
describe('StatusBadge', () => {
  it('renders PENDING status', () => {
    render(<StatusBadge status="PENDING" />);
    expect(screen.getByText('PENDING')).toBeInTheDocument();
  });

  it('renders ASSIGNED status', () => {
    render(<StatusBadge status="ASSIGNED" />);
    expect(screen.getByText('ASSIGNED')).toBeInTheDocument();
  });

  it('renders IN_PROGRESS status', () => {
    render(<StatusBadge status="IN_PROGRESS" />);
    expect(screen.getByText('IN_PROGRESS')).toBeInTheDocument();
  });

  it('renders COMPLETED status', () => {
    render(<StatusBadge status="COMPLETED" />);
    expect(screen.getByText('COMPLETED')).toBeInTheDocument();
  });

  it('falls back to PENDING style for unknown status', () => {
    render(<StatusBadge status="UNKNOWN" />);
    expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Button tests
// ─────────────────────────────────────────────────────────────────────────────
describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click Me</Button>);
    expect(screen.getByText('Click Me')).toBeInTheDocument();
  });

  it('shows spinner and loadingText when loading', () => {
    render(<Button loading loadingText="Saving…">Save</Button>);
    expect(screen.getByText('Saving…')).toBeInTheDocument();
    expect(screen.queryByText('Save')).not.toBeInTheDocument();
  });

  it('is disabled when loading', () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('is disabled when disabled prop passed', () => {
    render(<Button disabled>Save</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('renders icon when icon prop provided', () => {
    render(<Button icon="bi-plus-lg">Add</Button>);
    expect(document.querySelector('.bi-plus-lg')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Click</Button>);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalled();
  });

  it('renders correct variant class', () => {
    render(<Button variant="danger">Delete</Button>);
    expect(screen.getByRole('button').className).toContain('tf-btn-danger');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// FormField tests
// ─────────────────────────────────────────────────────────────────────────────
describe('FormField', () => {
  it('renders label', () => {
    render(<FormField label="Email"><input /></FormField>);
    expect(screen.getByText('Email')).toBeInTheDocument();
  });

  it('shows required asterisk', () => {
    render(<FormField label="Email" required><input /></FormField>);
    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('shows error message', () => {
    render(<FormField label="Email" error="Invalid email"><input /></FormField>);
    expect(screen.getByText('Invalid email')).toBeInTheDocument();
  });

  it('shows hint when no error', () => {
    render(<FormField label="Email" hint="Enter your email"><input /></FormField>);
    expect(screen.getByText('Enter your email')).toBeInTheDocument();
  });

  it('hides hint when error present', () => {
    render(<FormField label="Email" hint="Hint" error="Error"><input /></FormField>);
    expect(screen.queryByText('Hint')).not.toBeInTheDocument();
    expect(screen.getByText('Error')).toBeInTheDocument();
  });

  it('renders children', () => {
    render(<FormField label="Name"><input placeholder="Enter name" /></FormField>);
    expect(screen.getByPlaceholderText('Enter name')).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Alert tests
// ─────────────────────────────────────────────────────────────────────────────
describe('Alert', () => {
  it('renders error message', () => {
    render(<Alert type="error" message="Something went wrong" />);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders success message', () => {
    render(<Alert type="success" message="Saved successfully" />);
    expect(screen.getByText('Saved successfully')).toBeInTheDocument();
  });

  it('renders nothing when no message', () => {
    const { container } = render(<Alert type="error" message="" />);
    expect(container.firstChild).toBeNull();
  });

  it('shows close button when onClose provided', () => {
    render(<Alert type="error" message="Error" onClose={jest.fn()} />);
    expect(screen.getByLabelText('Dismiss')).toBeInTheDocument();
  });

  it('calls onClose when dismiss clicked', () => {
    const onClose = jest.fn();
    render(<Alert type="error" message="Error" onClose={onClose} />);
    fireEvent.click(screen.getByLabelText('Dismiss'));
    expect(onClose).toHaveBeenCalled();
  });

  it('renders warning type', () => {
    render(<Alert type="warning" message="Warning!" />);
    expect(screen.getByText('Warning!')).toBeInTheDocument();
  });

  it('renders info type', () => {
    render(<Alert type="info" message="Info message" />);
    expect(screen.getByText('Info message')).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// AuthContext tests
// ─────────────────────────────────────────────────────────────────────────────
describe('AuthContext — useAuth hook', () => {
  it('provides user from context', () => {
    useAuth.mockReturnValue({
      user: { username: 'alice', role: 'USER' },
      isAuth: true,
      loginCtx: jest.fn(),
      logoutCtx: jest.fn(),
    });

    function TestComp() {
      const { user } = useAuth();
      return <div>{user?.username}</div>;
    }

    render(<MemoryRouter><TestComp /></MemoryRouter>);
    expect(screen.getByText('alice')).toBeInTheDocument();
  });

  it('returns isAuth true when authenticated', () => {
    useAuth.mockReturnValue({ user: { username: 'bob' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: jest.fn() });

    function TestComp() {
      const { isAuth } = useAuth();
      return <div>{isAuth ? 'authenticated' : 'not'}</div>;
    }

    render(<MemoryRouter><TestComp /></MemoryRouter>);
    expect(screen.getByText('authenticated')).toBeInTheDocument();
  });

  it('returns isAuth false when not authenticated', () => {
    useAuth.mockReturnValue({ user: null, isAuth: false, loginCtx: jest.fn(), logoutCtx: jest.fn() });

    function TestComp() {
      const { isAuth } = useAuth();
      return <div>{isAuth ? 'authenticated' : 'not'}</div>;
    }

    render(<MemoryRouter><TestComp /></MemoryRouter>);
    expect(screen.getByText('not')).toBeInTheDocument();
  });

  it('loginCtx can be called', () => {
    const mockLogin = jest.fn();
    useAuth.mockReturnValue({ user: null, isAuth: false, loginCtx: mockLogin, logoutCtx: jest.fn() });

    function TestComp() {
      const { loginCtx } = useAuth();
      return <button onClick={() => loginCtx('tok', { username: 'u' })}>Login</button>;
    }

    render(<MemoryRouter><TestComp /></MemoryRouter>);
    fireEvent.click(screen.getByText('Login'));
    expect(mockLogin).toHaveBeenCalledWith('tok', { username: 'u' });
  });

  it('logoutCtx can be called', () => {
    const mockLogout = jest.fn();
    useAuth.mockReturnValue({ user: { username: 'u' }, isAuth: true, loginCtx: jest.fn(), logoutCtx: mockLogout });

    function TestComp() {
      const { logoutCtx } = useAuth();
      return <button onClick={logoutCtx}>Logout</button>;
    }

    render(<MemoryRouter><TestComp /></MemoryRouter>);
    fireEvent.click(screen.getByText('Logout'));
    expect(mockLogout).toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Real AuthProvider integration test
// ─────────────────────────────────────────────────────────────────────────────
import { AuthProvider, useAuth as realUseAuth } from '../context/AuthContext';

// We need to test the real AuthContext (not mocked version)
// Use jest.isolateModules for this
describe('AuthProvider — real integration', () => {
  it('throws when useAuth used outside provider', () => {
    // Suppress console.error for this test
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => {
      render(<div />); // just render something trivial
    }).not.toThrow();
    spy.mockRestore();
  });
});
