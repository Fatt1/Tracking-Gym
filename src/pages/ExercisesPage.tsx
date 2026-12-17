import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Check, X } from 'lucide-react';
import { DEFAULT_MUSCLE_GROUPS } from '../constants/muscleGroups';
import type { Exercise } from '../types/gym';
import { normalizeVietnamese } from '../utils/schedule';

interface ExercisesPageProps {
  exercises: Exercise[];
  onSaveExercise: (
    exercise: Omit<Exercise, 'id' | 'updatedAt'> & { id?: string }
  ) => Promise<string>;
  onDeleteExercise: (exerciseId: string) => Promise<void>;
}

export function ExercisesPage({
  exercises,
  onSaveExercise,
  onDeleteExercise,
}: ExercisesPageProps) {
  const [search, setSearch] = useState('');
  const [filterGroup, setFilterGroup] = useState<string>('Tất cả');
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState(DEFAULT_MUSCLE_GROUPS[0]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editGroup, setEditGroup] = useState('');

  const filtered = useMemo(() => {
    const q = normalizeVietnamese(search);
    return exercises.filter((ex) => {
      const groupOk = filterGroup === 'Tất cả' || ex.muscleGroup === filterGroup;
      const queryOk = !q || normalizeVietnamese(ex.name).includes(q);
      return groupOk && queryOk;
    });
  }, [exercises, search, filterGroup]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || isAdding) return;
    setIsAdding(true);
    try {
      await onSaveExercise({ name: newName.trim(), muscleGroup: newGroup });
      setNewName('');
    } finally {
      setIsAdding(false);
    }
  };

  const startEdit = (ex: Exercise) => {
    setEditingId(ex.id);
    setEditName(ex.name);
    setEditGroup(ex.muscleGroup);
  };

  const confirmEdit = async () => {
    if (!editingId || !editName.trim()) return;
    await onSaveExercise({ id: editingId, name: editName.trim(), muscleGroup: editGroup });
    setEditingId(null);
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAdd}
        className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Thêm bài tập mới
        </p>
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Tên bài tập (VD: Đẩy ngực trên)"
          className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
        />
        <div className="flex gap-2">
          <select
            value={newGroup}
            onChange={(e) => setNewGroup(e.target.value)}
            className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
          >
            {DEFAULT_MUSCLE_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white active:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Thêm
          </button>
        </div>
      </form>

      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm trong danh sách bài tập..."
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['Tất cả', ...DEFAULT_MUSCLE_GROUPS].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setFilterGroup(g)}
              className={`min-h-9 shrink-0 rounded-full px-3 text-xs font-medium transition ${
                filterGroup === g
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map((ex) => (
          <div
            key={ex.id}
            className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
          >
            {editingId === ex.id ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={editGroup}
                    onChange={(e) => setEditGroup(e.target.value)}
                    className="min-h-10 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    {DEFAULT_MUSCLE_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label="Lưu sửa"
                    onClick={confirmEdit}
                    className="flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-emerald-600 text-white"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Hủy sửa"
                    onClick={() => setEditingId(null)}
                    className="flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-slate-200 text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{ex.name}</p>
                  <span className="mt-0.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                    {ex.muscleGroup}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Sửa ${ex.name}`}
                    onClick={() => startEdit(ex)}
                    className="flex min-h-10 min-w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa ${ex.name}`}
                    onClick={() => onDeleteExercise(ex.id)}
                    className="flex min-h-10 min-w-10 items-center justify-center rounded-xl text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-400">
            Không tìm thấy bài tập nào.
          </p>
        )}
      </div>
    </div>
  );
}
