import { useState, useCallback, useRef } from 'react';
import type { AgentRole, AgentStatus, Finding } from '@meridian/shared';

interface AgentState {
    status: AgentStatus;
    headline?: string;
}

interface InvestigationState {
    phase: 'idle' | 'researching' | 'verdict' | 'complete';
    query: string;
    agents: Record<AgentRole, AgentState>;
    findings: Finding[];
    speeches: Array<{ agent: AgentRole; text: string; headline?: string; verdict?: string }>;
    report: string | null;
    verdictData: any;
    duration: number | null;
    error: string | null;
    isRunning: boolean;
}

const initialAgents: Record<AgentRole, AgentState> = {
    researcher: { status: 'idle' },
    counterpoint: { status: 'idle' },
    verdict: { status: 'idle' },
};

export function useInvestigation() {
    const [state, setState] = useState<InvestigationState>({
        phase: 'idle',
        query: '',
        agents: { ...initialAgents },
        findings: [],
        speeches: [],
        report: null,
        verdictData: null,
        duration: null,
        error: null,
        isRunning: false,
    });

    const abortRef = useRef<AbortController | null>(null);

    const processEvent = useCallback((event: any) => {
        setState(prev => {
            const next = { ...prev };

            switch (event.type) {
                case 'status': {
                    const agent = event.agent as AgentRole;
                    next.agents = {
                        ...prev.agents,
                        [agent]: { ...prev.agents[agent], status: event.data.status },
                    };
                    // Update phase based on which agents are working
                    if (agent === 'verdict' && event.data.status === 'working') {
                        next.phase = 'verdict';
                    }
                    break;
                }

                case 'finding': {
                    next.findings = [...prev.findings, event.data];
                    break;
                }

                case 'speech': {
                    next.speeches = [...prev.speeches, {
                        agent: event.agent,
                        text: event.data.text,
                        headline: event.data.headline,
                        verdict: event.data.verdict,
                    }];
                    break;
                }

                case 'report': {
                    next.report = event.data.markdown;
                    next.verdictData = event.data.verdict;
                    break;
                }

                case 'error': {
                    const agent = event.agent as AgentRole;
                    next.agents = {
                        ...prev.agents,
                        [agent]: { ...prev.agents[agent], status: 'error' },
                    };
                    next.error = event.data.error || 'An error occurred';
                    break;
                }

                case 'done': {
                    next.phase = 'complete';
                    next.isRunning = false;
                    next.duration = event.data.duration_ms;
                    break;
                }
            }

            return next;
        });
    }, []);

    const start = useCallback(async (query: string) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setState({
            phase: 'researching',
            query,
            agents: {
                researcher: { status: 'working' },
                counterpoint: { status: 'working' },
                verdict: { status: 'idle' },
            },
            findings: [],
            speeches: [],
            report: null,
            verdictData: null,
            duration: null,
            error: null,
            isRunning: true,
        });

        try {
            const response = await fetch('/api/investigate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query }),
                signal: controller.signal,
            });

            if (!response.ok) throw new Error(`API error: ${response.status}`);

            const reader = response.body?.getReader();
            if (!reader) throw new Error('No response stream');

            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const event = JSON.parse(line.slice(6));
                            processEvent(event);
                        } catch { /* skip malformed */ }
                    }
                }
            }
        } catch (err: any) {
            if (err.name !== 'AbortError') {
                setState(prev => ({
                    ...prev,
                    error: err.message,
                    isRunning: false,
                    phase: 'complete',
                }));
            }
        }
    }, [processEvent]);

    const reset = useCallback(() => {
        abortRef.current?.abort();
        setState({
            phase: 'idle',
            query: '',
            agents: { ...initialAgents },
            findings: [],
            speeches: [],
            report: null,
            verdictData: null,
            duration: null,
            error: null,
            isRunning: false,
        });
    }, []);

    return { ...state, start, reset };
}
