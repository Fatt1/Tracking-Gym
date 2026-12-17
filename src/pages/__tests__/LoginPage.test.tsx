import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../LoginPage';

describe('LoginPage', () => {
  it('submits username and password on form submit', () => {
    const onLogin = vi.fn().mockResolvedValue(undefined);
    render(<LoginPage onLogin={onLogin} />);

    fireEvent.change(screen.getByLabelText(/Tài khoản/i), {
      target: { value: 'admin' },
    });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/i), {
      target: { value: 'Phat@2005' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Đăng nhập/i }));

    expect(onLogin).toHaveBeenCalledWith('admin', 'Phat@2005');
  });
});
