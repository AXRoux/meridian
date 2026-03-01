// ============================================================
// MERIDIAN — Shared Types & Constants (local for frontend)
// ============================================================

export type AgentRole =
    | 'planner'
    | 'web_recon'
    | 'news_intel'
    | 'tech_recon'
    | 'social_intel'
    | 'analyst'
    | 'report_writer';

export type AgentStatus = 'idle' | 'working' | 'complete' | 'error';

export interface AgentEvent {
    type: 'status' | 'finding' | 'insight' | 'report' | 'error' | 'done';
    agent: AgentRole;
    data: any;
    timestamp: number;
}

export const AGENT_META: Record<AgentRole, { name: string; icon: string; color: string }> = {
    planner: { name: 'Mission Planner', icon: '🎯', color: '#8b5cf6' },
    web_recon: { name: 'Web Recon', icon: '🔍', color: '#3b82f6' },
    news_intel: { name: 'News Intel', icon: '📰', color: '#f59e0b' },
    tech_recon: { name: 'Tech Recon', icon: '⚙️', color: '#10b981' },
    social_intel: { name: 'Social Intel', icon: '💬', color: '#ec4899' },
    analyst: { name: 'Analyst', icon: '🧠', color: '#6366f1' },
    report_writer: { name: 'Report Writer', icon: '📄', color: '#14b8a6' },
};
