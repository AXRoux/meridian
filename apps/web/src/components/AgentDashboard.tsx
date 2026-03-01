import React, { useEffect, useRef } from 'react';
import anime from 'animejs';
import type { AgentRole, AgentStatus } from '@meridian/shared';
import { ConfidenceGauge } from './ConfidenceGauge';

const AGENT_META: Record<AgentRole, {
    name: string; persona: string; icon: string; color: string; avatar: string; description: string;
}> = {
    researcher: {
        name: 'SABA',
        persona: 'Research Agent',
        icon: '🔍',
        color: '#3b82f6',
        avatar: '/assets/saba.png',
        description: 'Gathering evidence and data to support the case',
    },
    counterpoint: {
        name: 'Mamba',
        persona: 'Counterpoint Agent',
        icon: '⚖️',
        color: '#f59e0b',
        avatar: '/assets/mamba.png',
        description: 'Identifying risks, red flags, and alternative perspectives',
    },
    verdict: {
        name: 'Magistral',
        persona: 'Verdict Agent',
        icon: '🎯',
        color: '#10b981',
        avatar: '/assets/magistral.png',
        description: 'Synthesizing all evidence into a clear decision',
    },
};

interface AgentState {
    status: AgentStatus;
    headline?: string;
}

interface DecisionDashboardProps {
    agents: Record<AgentRole, AgentState>;
    verdictData?: any;
    currentSpeaker?: string | null;
    onChatAgent?: (agent: AgentRole) => void;
}

function AgentCard({ role, agentState, verdictData, isSpeaking, onChat }: {
    role: AgentRole;
    agentState: AgentState;
    verdictData?: any;
    isSpeaking: boolean;
    onChat?: () => void;
}) {
    const meta = AGENT_META[role];
    const isWorking = agentState.status === 'working';
    const isComplete = agentState.status === 'complete';
    const showVerdict = role === 'verdict' && verdictData?.verdict;

    const verdictColor = verdictData?.verdict === 'PROCEED' ? '#10b981'
        : verdictData?.verdict === 'CAUTION' ? '#f59e0b'
            : verdictData?.verdict === 'AVOID' ? '#ef4444' : '#6366f1';

    const verdictClass = verdictData?.verdict === 'PROCEED' ? 'verdict--proceed'
        : verdictData?.verdict === 'CAUTION' ? 'verdict--caution'
            : verdictData?.verdict === 'AVOID' ? 'verdict--avoid' : '';

    // Parse confidence into a number for the gauge
    const confidenceNum = verdictData?.confidence
        ? (typeof verdictData.confidence === 'number'
            ? verdictData.confidence
            : parseInt(verdictData.confidence) || ({ 'high': 88, 'medium': 72, 'low': 35 } as Record<string, number>)[String(verdictData.confidence).toLowerCase()] || 70)
        : 0;

    return (
        <div
            className="premium-card"
            style={{
                flex: role === 'verdict' ? '1 1 100%' : '1 1 calc(50% - 0.5rem)',
                minWidth: '280px',
                opacity: 0,
            }}
        >
            <div style={{ display: 'flex', gap: '1rem', height: '100%' }}>
                {/* Avatar */}
                <div style={{
                    width: '56px', height: '56px',
                    border: `1px solid ${isWorking ? meta.color : 'var(--border)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, overflow: 'hidden', position: 'relative',
                    transition: 'border-color 0.3s ease',
                }}>
                    <img src={meta.avatar} alt={meta.name} style={{
                        width: '100%', height: '100%', objectFit: 'cover',
                    }} />
                    {/* Corner accents */}
                    <div className="corner-tl" />
                    <div className="corner-tr" />
                    <div className="corner-bl" />
                    <div className="corner-br" />
                </div>

                {/* Content */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <span className="prefix" style={{ marginBottom: '4px', letterSpacing: '0.25em', color: meta.color }}>
                                {isWorking ? '● PROCESSING' : isComplete ? '✓ ACTIVE' : '○ STANDBY'}
                            </span>
                            <h3 style={{
                                fontSize: role === 'verdict' ? '20px' : '15px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.1em',
                                color: 'var(--text-primary)',
                                margin: 0,
                                marginBottom: '2px',
                            }}>
                                {meta.name}
                            </h3>
                            <span style={{
                                fontSize: '9px',
                                fontWeight: 700,
                                letterSpacing: '0.15em',
                                textTransform: 'uppercase',
                                color: 'var(--text-muted)',
                            }}>
                                {meta.persona}
                            </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {isSpeaking && (
                                <span style={{
                                    fontSize: '8px',
                                    fontWeight: 900,
                                    letterSpacing: '0.15em',
                                    color: meta.color,
                                    padding: '3px 8px',
                                    border: `1px solid ${meta.color}`,
                                    animation: 'pulse 1.5s ease-in-out infinite',
                                }}>
                                    ● SPEAKING
                                </span>
                            )}
                            {/* Talk to agent button */}
                            {isComplete && onChat && (
                                <button
                                    className="audio-btn"
                                    onClick={onChat}
                                    title={`Talk to ${meta.name}`}
                                >
                                    CHAT
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Terminal-style output */}
                    <div style={{
                        marginTop: '0.75rem',
                        fontFamily: '"SF Mono", "Fira Code", monospace',
                        fontSize: '10px',
                        lineHeight: 1.5,
                        color: isComplete ? 'var(--text-secondary)' : 'var(--text-muted)',
                        whiteSpace: 'pre-line',
                    }}>
                        {agentState.headline
                            ? `> ${agentState.headline}`
                            : isComplete
                                ? '> Analysis transmitted to orchestrator.'
                                : isWorking
                                    ? `> ${meta.description}...`
                                    : '> Waiting for input query.'}
                    </div>

                    {/* Verdict Display with Confidence Gauge */}
                    {showVerdict && (
                        <div style={{
                            marginTop: '1.5rem',
                            paddingTop: '1.5rem',
                            borderTop: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1.5rem',
                            flexWrap: 'wrap',
                        }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <span className={`verdict-badge ${verdictClass}`} style={{
                                    border: `1px solid ${verdictColor}`,
                                    background: 'transparent',
                                }}>
                                    {verdictData.verdict}
                                </span>
                                {verdictData.headline && (
                                    <span style={{
                                        fontSize: '12px',
                                        fontWeight: 600,
                                        color: 'var(--text-secondary)',
                                        maxWidth: '300px',
                                    }}>
                                        {verdictData.headline}
                                    </span>
                                )}
                            </div>
                            {/* Confidence Gauge */}
                            <ConfidenceGauge
                                confidence={confidenceNum}
                                verdict={verdictData.verdict}
                                size={100}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export function AgentDashboard({ agents, verdictData, currentSpeaker, onChatAgent }: DecisionDashboardProps) {
    const gridRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (gridRef.current) {
            anime({
                targets: gridRef.current.children,
                translateY: [30, 0],
                opacity: [0, 1],
                easing: 'easeOutExpo',
                duration: 800,
                delay: anime.stagger(150),
            });
        }
    }, []);

    const roles: AgentRole[] = ['researcher', 'counterpoint', 'verdict'];

    return (
        <div ref={gridRef} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            {roles.map(role => (
                <AgentCard
                    key={role}
                    role={role}
                    agentState={agents[role]}
                    verdictData={role === 'verdict' ? verdictData : undefined}
                    isSpeaking={currentSpeaker === role}
                    onChat={onChatAgent ? () => onChatAgent(role) : undefined}
                />
            ))}
        </div>
    );
}
