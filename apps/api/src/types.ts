// ============================================================
// MERIDIAN — Decision Engine Types (local copy for NestJS)
// Keep in sync with packages/shared/src/index.ts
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
