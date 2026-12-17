import { CalendarDays, Dumbbell, ListChecks, User } from 'lucide-react';

export type AppTab = 'workout' | 'calendar' | 'exercises' | 'profiles';

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const TABS: Array<{ id: AppTab; label: string; icon: typeof Dumbbell }> = [
  { id: 'workout', label: 'Hôm nay', icon: Dumbbell },
  { id: 'calendar', label: 'Lịch tập', icon: CalendarDays },
  { id: 'exercises', label: 'Bài tập', icon: ListChecks },
  { id: 'profiles', label: 'Hồ sơ', icon: User },
];

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors ${
                active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
