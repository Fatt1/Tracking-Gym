import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Profile } from '../../types/gym';
import { ProfilesPage } from '../ProfilesPage';

const mockProfiles: Profile[] = [
  {
    id: 'profile_1',
    name: 'Phát',
    gender: 'male',
    age: 25,
    heightCm: 175,
    weightKg: 70,
    activityLevel: 1.55,
    updatedAt: 1,
  },
  {
    id: 'profile_2',
    name: 'Minh',
    gender: 'male',
    age: 26,
    heightCm: 170,
    weightKg: 65,
    activityLevel: 1.375,
    updatedAt: 1,
  },
];

describe('ProfilesPage', () => {
  it('renders BMR and TDEE for selected profile and switches between profiles', () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ProfilesPage profiles={mockProfiles} onSaveProfile={onSave} />);

    // Profile 1: BMR = 1674, TDEE = 2594
    expect(screen.getByText('2,594')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Minh' }));
    const weightInput = screen.getByLabelText(/Cân nặng/i) as HTMLInputElement;
    expect(weightInput.value).toBe('65');

    fireEvent.change(weightInput, { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu hồ sơ/i }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'profile_2',
        name: 'Minh',
        weightKg: 70,
      })
    );
  });

  it('does not save invalid <= 0 weight and preserves unsaved input on snapshot update', () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <ProfilesPage profiles={mockProfiles} onSaveProfile={onSave} />
    );

    const weightInput = screen.getByLabelText(/Cân nặng/i) as HTMLInputElement;
    fireEvent.change(weightInput, { target: { value: '75' } });

    // Simulate incoming realtime snapshot update on same profile
    rerender(
      <ProfilesPage
        profiles={[{ ...mockProfiles[0], updatedAt: 999 }, mockProfiles[1]]}
        onSaveProfile={onSave}
      />
    );
    expect(weightInput.value).toBe('75');

    fireEvent.change(weightInput, { target: { value: '-5' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu hồ sơ/i }));
    expect(onSave).not.toHaveBeenCalled();
  });
});
