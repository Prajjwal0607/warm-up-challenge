import {
  BookOpen,
  CalendarRange,
  Lightbulb,
  MessageSquare,
  Upload,
} from 'lucide-react';
import type { TabId } from '../types';

interface TabNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  counts: {
    evidence: number;
    insights: number;
    chat: number;
    plan: number;
    hasStory: boolean;
  };
}

const TABS: Array<{ id: TabId; label: string; icon: typeof Upload }> = [
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'insights', label: 'Insights', icon: Lightbulb },
  { id: 'ask', label: 'Ask', icon: MessageSquare },
  { id: 'plan', label: 'Plan', icon: CalendarRange },
  { id: 'story', label: 'Story', icon: BookOpen },
];

export function TabNav({ activeTab, onSelect, counts }: TabNavProps) {
  const getBadge = (id: TabId) => {
    if (id === 'upload' && counts.evidence > 0) return counts.evidence;
    if (id === 'insights' && counts.insights > 0) return counts.insights;
    if (id === 'ask' && counts.chat > 0) return counts.chat;
    if (id === 'plan' && counts.plan > 0) return `${counts.plan}Q`;
    if (id === 'story' && counts.hasStory) return '✓';
    return null;
  };

  return (
    <nav className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-1.5">
      {TABS.map(({ id, label, icon: Icon }) => {
        const active = activeTab === id;
        const badge = getBadge(id);
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
            {badge !== null && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs ${
                  active ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
