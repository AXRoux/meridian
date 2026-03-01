// ============================================================
// MERIDIAN — Decision Engine Shared Types
// ============================================================

export type AgentRole = 'researcher' | 'counterpoint' | 'verdict';

export type AgentStatus = 'idle' | 'working' | 'complete' | 'error';

export interface AgentEvent {
  type: 'status' | 'finding' | 'speech' | 'report' | 'error' | 'done';
  agent: AgentRole;
  data: any;
  timestamp: number;
}

export interface Finding {
  title: string;
  content: string;
  source?: string;
  agent: AgentRole;
}

export interface VerdictResult {
  verdict: 'YES' | 'NO' | 'CONDITIONAL';
  confidence: 'high' | 'medium' | 'low';
  headline: string;
  reasoning: string;
  next_steps: string[];
  spoken_summary: string;
}

// SSE event names sent from server → client
export const SSE_EVENTS = {
  AGENT_STATUS: 'agent_status',
  FINDING: 'finding',
  SPEECH: 'speech',
  REPORT: 'report',
  ERROR: 'error',
  DONE: 'done',
} as const;

// Agent metadata for UI display
export const AGENT_META: Record<AgentRole, { name: string; icon: string; color: string }> = {
  researcher: { name: 'Research', icon: '🔍', color: '#3b82f6' },
  counterpoint: { name: 'Counterpoint', icon: '⚖️', color: '#f59e0b' },
  verdict: { name: 'Verdict', icon: '🎯', color: '#10b981' },
};
