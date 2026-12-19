export type TabId = 'upload' | 'insights' | 'ask' | 'plan' | 'story';

export interface EvidenceItem {
  id: string; // e.g. "E1", "E2"
  source: string;
  date: string;
  text: string;
  private: boolean;
}

export type InsightType = 'pattern' | 'turning_point' | 'blind_spot';
export type ConfidenceLevel = 'high' | 'medium' | 'thin';

export interface ChallengeResult {
  id: string;
  reason: string;
  verdict: 'revised' | 'defended';
  why: string;
  updated_insight?: string;
  timestamp: string;
}

export interface Insight {
  id: string; // e.g. "I1", "I2"
  title: string;
  insight: string;
  type: InsightType;
  evidence_ids: string[];
  confidence: ConfidenceLevel;
  caveat: string;
  private: boolean;
  challenges: ChallengeResult[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface PlanGoal {
  title: string;
  linked_insight_ids: string[];
  capacity_rationale: string;
  target_metric: string;
}

export interface PlanQuarter {
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  theme: string;
  goals: PlanGoal[];
}

export interface LeakCheckResult {
  passed: boolean;
  summary: string;
  flagged_snippets: string[];
}

export interface StoryResult {
  markdown: string;
  generatedAt: string;
  leakCheck: LeakCheckResult;
}
