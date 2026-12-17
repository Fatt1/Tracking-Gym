import { beforeEach, describe, expect, it, vi } from 'vitest';

const signInMock = vi.fn();
const createUserMock = vi.fn();
const signOutMock = vi.fn();

vi.mock('../../lib/firebase', () => ({
  auth: { __mockAuth: true },
  isFirebaseConfigured: true,
}));

vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: (...args: unknown[]) => signInMock(...args),
  createUserWithEmailAndPassword: (...args: unknown[]) => createUserMock(...args),
  signOut: (...args: unknown[]) => signOutMock(...args),
}));

import { loginWithCredentials, toFirebaseEmail } from '../authService';

describe('authService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('maps plain username to synthetic email and keeps full email intact', () => {
    expect(toFirebaseEmail('admin')).toBe('admin@tracking-gym.local');
    expect(toFirebaseEmail('  Admin ')).toBe('admin@tracking-gym.local');
    expect(toFirebaseEmail('phat@gmail.com')).toBe('phat@gmail.com');
  });

  it('auto-creates default admin account on first login when sign-in returns invalid-credential', async () => {
    signInMock.mockRejectedValueOnce({ code: 'auth/invalid-credential' });
    createUserMock.mockResolvedValueOnce({ user: { uid: 'u1' } });

    await loginWithCredentials('admin', 'Phat@2005');

    expect(signInMock).toHaveBeenCalledWith(
      { __mockAuth: true },
      'admin@tracking-gym.local',
      'Phat@2005'
    );
    expect(createUserMock).toHaveBeenCalledWith(
      { __mockAuth: true },
      'admin@tracking-gym.local',
      'Phat@2005'
    );
  });

  it('does not auto-create when password does not match default password', async () => {
    signInMock.mockRejectedValueOnce({ code: 'auth/invalid-credential' });

    await expect(loginWithCredentials('admin', 'wrongpass')).rejects.toThrow();
    expect(createUserMock).not.toHaveBeenCalled();
  });
});
