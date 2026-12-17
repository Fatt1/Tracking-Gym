import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./lib/firebase', () => ({
  db: null,
  auth: null,
  isFirebaseConfigured: false,
}));

import App from './App';

describe('App', () => {
  it('requires login and displays demo-mode warning banner after signing in', async () => {
    render(<App />);

    expect(screen.getByRole('button', { name: /Đăng nhập/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Tài khoản/i), {
      target: { value: 'admin' },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: 'Phat@2005' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Đăng nhập/i }));

    expect(await screen.findByRole('button', { name: /Đăng xuất/i })).toBeInTheDocument();
    expect(screen.getByText(/Chưa cấu hình Firebase \(\.env\)/i)).toBeInTheDocument();
  });
});
