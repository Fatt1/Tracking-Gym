import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./lib/firebase', () => ({
  db: null,
  isFirebaseConfigured: false,
}));

import App from './App';

describe('App', () => {
  it('displays clear demo-mode warning banner when Firebase is not configured', () => {
    render(<App />);
    expect(
      screen.getByText(/Chưa cấu hình Firebase/i)
    ).toBeInTheDocument();
  });
});
