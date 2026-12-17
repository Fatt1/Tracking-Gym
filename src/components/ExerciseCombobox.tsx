import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { DEFAULT_MUSCLE_GROUPS } from '../constants/muscleGroups';
import type { Exercise } from '../types/gym';
import { normalizeVietnamese } from '../utils/schedule';

interface ExerciseComboboxProps {
  exercises: Exercise[];
  selectedMuscleGroups: string[];
  onSelectExercise: (exercise: Exercise) => void;
  onQuickCreateExercise: (name: string, muscleGroup: string) => Promise<string>;
}

export function ExerciseCombobox({
  exercises,
  selectedMuscleGroups,
  onSelectExercise,
  onQuickCreateExercise,
}: ExerciseComboboxProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const normalizedQuery = normalizeVietnamese(query);

  const filtered = useMemo(() => {
    const matched = exercises.filter((ex) => {
      if (!normalizedQuery) return true;
      return (
        normalizeVietnamese(ex.name).includes(normalizedQuery) ||
        normalizeVietnamese(ex.muscleGroup).includes(normalizedQuery)
      );
    });

    return [...matched].sort((a, b) => {
      const aMatch = selectedMuscleGroups.includes(a.muscleGroup) ? 0 : 1;
      const bMatch = selectedMuscleGroups.includes(b.muscleGroup) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.name.localeCompare(b.name);
    });
  }, [exercises, normalizedQuery, selectedMuscleGroups]);

  const hasExactMatch = exercises.some(
    (ex) => normalizeVietnamese(ex.name) === normalizedQuery
  );

  const defaultGroup = selectedMuscleGroups[0] ?? DEFAULT_MUSCLE_GROUPS[0];

  const handleSelect = (ex: Exercise) => {
    onSelectExercise(ex);
    setQuery('');
    setOpen(false);
  };

  const handleQuickCreate = async () => {
    const trimmed = query.trim();
    if (!trimmed || isCreating) return;
    setIsCreating(true);
    try {
      const id = await onQuickCreateExercise(trimmed, defaultGroup);
      onSelectExercise({
        id,
        name: trimmed,
        muscleGroup: defaultGroup,
        updatedAt: Date.now(),
      });
      setQuery('');
      setOpen(false);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Tìm bài tập hoặc gõ tên để thêm..."
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-9 text-sm shadow-xs focus:border-blue-500 focus:outline-none"
        />
        {(query || open) && (
          <button
            type="button"
            aria-label="Đóng tìm kiếm"
            onClick={() => {
              setQuery('');
              setOpen(false);
            }}
            className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
          {filtered.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => handleSelect(ex)}
              className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-blue-50 active:bg-blue-100"
            >
              <span className="font-medium text-slate-800">{ex.name}</span>
              <span className="ml-2 shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                {ex.muscleGroup}
              </span>
            </button>
          ))}

          {query.trim() && !hasExactMatch && (
            <button
              type="button"
              disabled={isCreating}
              onClick={handleQuickCreate}
              className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 text-left text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>
                + Thêm bài "{query.trim()}" ({defaultGroup})
              </span>
            </button>
          )}

          {filtered.length === 0 && !query.trim() && (
            <p className="px-3 py-2 text-center text-xs text-slate-400">
              Chưa có bài tập nào
            </p>
          )}
        </div>
      )}
    </div>
  );
}
