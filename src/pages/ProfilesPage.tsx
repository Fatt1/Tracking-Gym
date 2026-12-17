import { useEffect, useState } from 'react';
import { ACTIVITY_LEVELS } from '../constants/muscleGroups';
import type { ActivityLevel, Gender, Profile } from '../types/gym';
import { calculateBmrAndTdee } from '../utils/tdee';

interface ProfilesPageProps {
  profiles: Profile[];
  onSaveProfile: (profile: Profile) => Promise<void>;
}

export function ProfilesPage({ profiles, onSaveProfile }: ProfilesPageProps) {
  const [selectedId, setSelectedId] = useState<string>(profiles[0]?.id ?? 'profile_1');
  const current = profiles.find((p) => p.id === selectedId) ?? profiles[0];

  const [name, setName] = useState(current?.name ?? '');
  const [gender, setGender] = useState<Gender>(current?.gender ?? 'male');
  const [age, setAge] = useState(String(current?.age ?? 25));
  const [heightCm, setHeightCm] = useState(String(current?.heightCm ?? 170));
  const [weightKg, setWeightKg] = useState(String(current?.weightKg ?? 65));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    current?.activityLevel ?? 1.55
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!current) return;
    setName(current.name);
    setGender(current.gender);
    setAge(String(current.age));
    setHeightCm(String(current.heightCm));
    setWeightKg(String(current.weightKg));
    setActivityLevel(current.activityLevel);
    setValidationError(null);
  }, [current?.id]);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = setTimeout(() => setSavedNotice(false), 2000);
    return () => clearTimeout(timer);
  }, [savedNotice]);

  if (!current) return null;

  const metrics = calculateBmrAndTdee({
    gender,
    age: Number(age),
    heightCm: Number(heightCm),
    weightKg: Number(weightKg),
    activityLevel,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAge = Number(age);
    const numHeight = Number(heightCm);
    const numWeight = Number(weightKg);

    if (
      !Number.isFinite(numAge) ||
      numAge <= 0 ||
      !Number.isFinite(numHeight) ||
      numHeight <= 0 ||
      !Number.isFinite(numWeight) ||
      numWeight <= 0
    ) {
      setValidationError('Tuổi, chiều cao và cân nặng phải lớn hơn 0.');
      return;
    }

    setValidationError(null);
    await onSaveProfile({
      ...current,
      name: name.trim() || current.name,
      gender,
      age: numAge,
      heightCm: numHeight,
      weightKg: numWeight,
      activityLevel,
      updatedAt: Date.now(),
    });
    setSavedNotice(true);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-200/70 p-1">
        {profiles.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedId(p.id)}
            className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition ${
              p.id === current.id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-4 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-blue-100">TDEE (Năng lượng duy trì)</p>
            <p className="mt-0.5 text-3xl font-bold tracking-tight">
              {metrics ? metrics.tdee.toLocaleString('en-US') : '--'}
              <span className="ml-1 text-sm font-normal text-blue-100">kcal/ngày</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-blue-100">BMR</p>
            <p className="text-lg font-semibold">
              {metrics ? metrics.bmr.toLocaleString('en-US') : '--'}
            </p>
          </div>
        </div>
        {metrics && (
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/20 pt-2.5 text-xs text-blue-50">
            <div>Giảm mỡ (-400): {metrics.tdee - 400} kcal</div>
            <div className="text-right">Tăng cơ (+300): {metrics.tdee + 300} kcal</div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div>
          <label htmlFor="profile-name" className="mb-1 block text-xs font-medium text-slate-600">
            Tên hiển thị
          </label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">Giới tính</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['male', 'female'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`min-h-11 rounded-xl border text-sm font-medium ${
                    gender === g
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  {g === 'male' ? 'Nam' : 'Nữ'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="profile-age" className="mb-1 block text-xs font-medium text-slate-600">
              Tuổi
            </label>
            <input
              id="profile-age"
              type="number"
              inputMode="numeric"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="profile-height" className="mb-1 block text-xs font-medium text-slate-600">
              Chiều cao (cm)
            </label>
            <input
              id="profile-height"
              type="number"
              inputMode="decimal"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-weight" className="mb-1 block text-xs font-medium text-slate-600">
              Cân nặng (kg)
            </label>
            <input
              id="profile-weight"
              type="number"
              step="0.1"
              inputMode="decimal"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="profile-activity" className="mb-1 block text-xs font-medium text-slate-600">
            Mức độ vận động
          </label>
          <select
            id="profile-activity"
            value={activityLevel}
            onChange={(e) => setActivityLevel(Number(e.target.value) as ActivityLevel)}
            className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
          >
            {ACTIVITY_LEVELS.map((lvl) => (
              <option key={lvl.value} value={lvl.value}>
                {lvl.label}
              </option>
            ))}
          </select>
        </div>

        {validationError && (
          <p className="text-xs font-medium text-rose-600">{validationError}</p>
        )}

        <button
          type="submit"
          className="min-h-11 w-full rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white active:bg-blue-700"
        >
          {savedNotice ? 'Đã lưu hồ sơ ✓' : 'Lưu hồ sơ'}
        </button>
      </form>
    </div>
  );
}
