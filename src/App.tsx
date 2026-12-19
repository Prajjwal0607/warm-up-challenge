import { LogOut, Sparkles } from 'lucide-react';
import { ApiKeyBanner } from './components/ApiKeyBanner';
import { AuthScreen } from './components/AuthScreen';
import { TabNav } from './components/TabNav';
import { AskTab } from './components/tabs/AskTab';
import { InsightsTab } from './components/tabs/InsightsTab';
import { PlanTab } from './components/tabs/PlanTab';
import { StoryTab } from './components/tabs/StoryTab';
import { UploadTab } from './components/tabs/UploadTab';
import { useLocalStorage } from './hooks/useLocalStorage';
import { DEFAULT_GEMINI_MODEL } from './services/gemini';
import type {
  ChatMessage,
  EvidenceItem,
  Insight,
  PlanQuarter,
  StoryResult,
  TabId,
} from './types';

export function App() {
  const defaultEnvKey = import.meta.env.VITE_GEMINI_API_KEY ?? '';
  const [authUser, setAuthUser] = useLocalStorage<string | null>('rewind_auth_user', null);
  const [apiKey, setApiKey] = useLocalStorage<string>('rewind_api_key', defaultEnvKey);
  const [model, setModel] = useLocalStorage<string>('rewind_gemini_model', DEFAULT_GEMINI_MODEL);
  const [activeTab, setActiveTab] = useLocalStorage<TabId>('rewind_active_tab', 'upload');
  const [evidence, setEvidence] = useLocalStorage<EvidenceItem[]>('rewind_evidence', []);
  const [insights, setInsights] = useLocalStorage<Insight[]>('rewind_insights', []);
  const [chatMessages, setChatMessages] = useLocalStorage<ChatMessage[]>('rewind_chat', []);
  const [plan, setPlan] = useLocalStorage<PlanQuarter[]>('rewind_plan', []);
  const [story, setStory] = useLocalStorage<StoryResult | null>('rewind_story', null);

  const toggleEvidencePrivate = (id: string) => {
    setEvidence((prev) =>
      prev.map((item) => (item.id === id ? { ...item, private: !item.private } : item)),
    );
  };

  const toggleInsightPrivate = (id: string) => {
    setInsights((prev) =>
      prev.map((item) => (item.id === id ? { ...item, private: !item.private } : item)),
    );
  };

  const handleClearAll = () => {
    setEvidence([]);
    setInsights([]);
    setChatMessages([]);
    setPlan([]);
    setStory(null);
  };

  if (!authUser) {
    return <AuthScreen onLogin={setAuthUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-white">
              <Sparkles className="h-6 w-6 text-indigo-400" />
              Rewind Lite
            </h1>
            <p className="text-sm text-slate-400">
              Year-in-Review Analyst — Evidence-grounded insights, Q&amp;A, quarterly planning &amp;
              privacy-checked stories
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs text-slate-400">{authUser}</span>
            <button
              type="button"
              onClick={() => setAuthUser(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </header>

        <ApiKeyBanner
          apiKey={apiKey}
          model={model}
          onChangeKey={setApiKey}
          onChangeModel={setModel}
        />

        <TabNav
          activeTab={activeTab}
          onSelect={setActiveTab}
          counts={{
            evidence: evidence.length,
            insights: insights.length,
            chat: chatMessages.length,
            plan: plan.length,
            hasStory: story !== null,
          }}
        />

        <main>
          {activeTab === 'upload' && (
            <UploadTab
              evidence={evidence}
              onSetEvidence={setEvidence}
              onTogglePrivate={toggleEvidencePrivate}
              onClearAll={handleClearAll}
            />
          )}
          {activeTab === 'insights' && (
            <InsightsTab
              apiKey={apiKey}
              model={model}
              evidence={evidence}
              insights={insights}
              onSetInsights={setInsights}
              onTogglePrivate={toggleInsightPrivate}
            />
          )}
          {activeTab === 'ask' && (
            <AskTab
              apiKey={apiKey}
              model={model}
              evidence={evidence}
              messages={chatMessages}
              onSetMessages={setChatMessages}
            />
          )}
          {activeTab === 'plan' && (
            <PlanTab
              apiKey={apiKey}
              model={model}
              evidence={evidence}
              insights={insights}
              plan={plan}
              onSetPlan={setPlan}
            />
          )}
          {activeTab === 'story' && (
            <StoryTab
              apiKey={apiKey}
              model={model}
              evidence={evidence}
              insights={insights}
              story={story}
              onSetStory={setStory}
              onToggleEvidencePrivate={toggleEvidencePrivate}
              onToggleInsightPrivate={toggleInsightPrivate}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
