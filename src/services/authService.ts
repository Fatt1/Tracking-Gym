import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';

const DEFAULT_USERNAME = 'admin';
const DEFAULT_PASSWORD = 'Phat@2005';
const SYNTHETIC_DOMAIN = 'tracking-gym.local';

export function toFirebaseEmail(usernameOrEmail: string): string {
  const trimmed = usernameOrEmail.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed.includes('@') ? trimmed : `${trimmed}@${SYNTHETIC_DOMAIN}`;
}

export async function loginWithCredentials(
  usernameOrEmail: string,
  password: string
): Promise<void> {
  const normalizedUser = usernameOrEmail.trim().toLowerCase();

  if (!isFirebaseConfigured || !auth) {
    if (normalizedUser === DEFAULT_USERNAME && password === DEFAULT_PASSWORD) {
      return;
    }
    throw new Error('Sai tài khoản hoặc mật khẩu.');
  }

  const email = toFirebaseEmail(normalizedUser);
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? 'unknown';
    const isMissingUser =
      code === 'auth/user-not-found' || code === 'auth/invalid-credential';

    if (
      isMissingUser &&
      normalizedUser === DEFAULT_USERNAME &&
      password === DEFAULT_PASSWORD
    ) {
      try {
        await createUserWithEmailAndPassword(auth, email, password);
        return;
      } catch (createErr) {
        const createCode = (createErr as { code?: string })?.code ?? 'unknown';
        if (
          createCode === 'auth/operation-not-allowed' ||
          createCode === 'auth/configuration-not-found'
        ) {
          throw new Error(
            'Chưa bật Email/Password Sign-in trong Firebase Console (Authentication → Sign-in method → Email/Password).'
          );
        }
        throw new Error(`Không thể tạo tài khoản mặc định (${createCode}).`);
      }
    }

    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found'
    ) {
      throw new Error(
        'Chưa bật Email/Password Sign-in trong Firebase Console (Authentication → Sign-in method → Email/Password).'
      );
    }

    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      throw new Error('Sai tài khoản hoặc mật khẩu.');
    }

    throw new Error(`Lỗi đăng nhập Firebase (${code}).`);
  }
}

export async function logout(): Promise<void> {
  if (auth) {
    await signOut(auth);
  }
}
