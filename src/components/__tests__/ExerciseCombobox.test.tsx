import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Exercise } from '../../types/gym';
import { ExerciseCombobox } from '../ExerciseCombobox';

const exercises: Exercise[] = [
  { id: 'e1', name: 'Đẩy ngực ngang', muscleGroup: 'Ngực', updatedAt: 1 },
  { id: 'e2', name: 'Kéo xô', muscleGroup: 'Lưng', updatedAt: 1 },
  { id: 'e3', name: 'Gập bụng', muscleGroup: 'Bụng', updatedAt: 1 },
];

describe('ExerciseCombobox', () => {
  it('filters Vietnamese exercises without diacritics and selects item', () => {
    const onSelect = vi.fn();
    const onQuickCreate = vi.fn();

    render(
      <ExerciseCombobox
        exercises={exercises}
        selectedMuscleGroups={['Ngực']}
        onSelectExercise={onSelect}
        onQuickCreateExercise={onQuickCreate}
      />
    );

    const input = screen.getByPlaceholderText(/Tìm bài tập/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'nguc' } });

    expect(screen.getByText('Đẩy ngực ngang')).toBeInTheDocument();
    expect(screen.queryByText('Kéo xô')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Đẩy ngực ngang'));
    expect(onSelect).toHaveBeenCalledWith(exercises[0]);
  });

  it('offers quick-create button when query has no exact match', async () => {
    const onSelect = vi.fn();
    const onQuickCreate = vi.fn().mockResolvedValue('e_new');

    render(
      <ExerciseCombobox
        exercises={exercises}
        selectedMuscleGroups={['Vai']}
        onSelectExercise={onSelect}
        onQuickCreateExercise={onQuickCreate}
      />
    );

    const input = screen.getByPlaceholderText(/Tìm bài tập/i);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Bay vai' } });

    const createBtn = screen.getByRole('button', { name: /\+ Thêm bài "Bay vai"/i });
    fireEvent.click(createBtn);

    expect(onQuickCreate).toHaveBeenCalledWith('Bay vai', 'Vai');
  });

  it('closes dropdown on outside pointerdown', () => {
    render(
      <div>
        <div data-testid="outside">Outside</div>
        <ExerciseCombobox
          exercises={exercises}
          selectedMuscleGroups={['Ngực']}
          onSelectExercise={vi.fn()}
          onQuickCreateExercise={vi.fn()}
        />
      </div>
    );

    const input = screen.getByPlaceholderText(/Tìm bài tập/i);
    fireEvent.focus(input);
    expect(screen.getByText('Đẩy ngực ngang')).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByTestId('outside'));
    expect(screen.queryByText('Đẩy ngực ngang')).not.toBeInTheDocument();
  });
});
