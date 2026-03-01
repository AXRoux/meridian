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

export declare const SSE_EVENTS: {
    readonly AGENT_STATUS: 'agent_status';
    readonly FINDING: 'finding';
    readonly SPEECH: 'speech';
    readonly REPORT: 'report';
    readonly ERROR: 'error';
    readonly DONE: 'done';
};

export declare const AGENT_META: Record<AgentRole, { name: string; icon: string; color: string }>;
