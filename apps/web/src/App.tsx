import React, { useEffect, useRef, useCallback, useState } from 'react';
import { SearchHero } from './components/SearchHero';
import { AgentDashboard } from './components/AgentDashboard';
import { FindingsFeed } from './components/FindingsFeed';
import { ReportView } from './components/ReportView';
import { VoicePoweredOrb } from './components/VoicePoweredOrb';
import { AgentChatPanel } from './components/AgentChatPanel';
import { useInvestigation } from './hooks/useInvestigation';
import { audioManager } from './lib/audioManager';
import type { AgentRole } from '@meridian/shared';

/**
 * Speaks each agent's findings in sequence via the global audioManager.
 * Prevents overlapping with chat panel audio.
 */
function useAgentVoice(speeches: Array<{ agent: string; text: string }>, enabled: boolean) {
    const [currentSpeaker, setCurrentSpeaker] = useState<string | null>(null);
    const queueRef = useRef<typeof speeches>([]);
    const playingRef = useRef(false);
    const spokenRef = useRef(new Set<string>());
    const agentFirstRef = useRef(new Set<string>());
    const enabledRef = useRef(enabled);
    enabledRef.current = enabled;

    const playNext = useCallback(async () => {
        if (playingRef.current || queueRef.current.length === 0) return;
        if (!enabledRef.current) return;

        playingRef.current = true;
        const speech = queueRef.current.shift()!;
        setCurrentSpeaker(speech.agent);

        const isFirst = !agentFirstRef.current.has(speech.agent);
        agentFirstRef.current.add(speech.agent);

        await audioManager.speak(speech.text, speech.agent, isFirst);

        setCurrentSpeaker(null);
        playingRef.current = false;
        playNext();
    }, []);

    // When speeches goes empty (reset), clear all refs so next run starts fresh
    useEffect(() => {
        if (speeches.length === 0) {
            audioManager.stop();
            queueRef.current = [];
            spokenRef.current.clear();
            agentFirstRef.current.clear();
            playingRef.current = false;
            setCurrentSpeaker(null);
            return;
        }

        for (const speech of speeches) {
            const key = `${speech.agent}-${speech.text.slice(0, 20)}`;
            if (!spokenRef.current.has(key)) {
                spokenRef.current.add(key);
                queueRef.current.push(speech);
                playNext();
            }
        }
    }, [speeches, playNext]);

    return currentSpeaker;
}

function useTheme() {
    const [theme, setTheme] = useState<'dark' | 'light'>(() => {
        return (localStorage.getItem('meridian-theme') as 'dark' | 'light') || 'dark';
    });

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('meridian-theme', theme);
    }, [theme]);

    const toggle = () => setTheme(t => t === 'dark' ? 'light' : 'dark');
    return { theme, toggle };
}

function App() {
    const {
        phase, query, agents, findings, speeches, report,
        verdictData, duration, error, start, reset, isRunning,
    } = useInvestigation();

    const { theme, toggle: toggleTheme } = useTheme();
    const [isListening, setIsListening] = useState(false);
    const [chatAgent, setChatAgent] = useState<AgentRole | null>(null);
    const [challengeInput, setChallengeInput] = useState('');
    const [isChallenging, setIsChallenging] = useState(false);
    const currentSpeaker = useAgentVoice(speeches, true);

    const handleChallenge = async () => {
        if (!challengeInput.trim() || isChallenging) return;
        setIsChallenging(true);
        try {
            // Re-run investigation with challenge context
            start(`${query} — CHALLENGE: ${challengeInput.trim()}`);
            setChallengeInput('');
        } finally {
            setIsChallenging(false);
        }
    };

    return (
        <div className="app-container">
            {/* ── Header ── */}
            <header style={{
                height: 'var(--header-height)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid var(--border)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img src="/assets/mistral-m-rainbow.svg" alt="Mistral" style={{ height: '24px' }} />
                    <span style={{
                        fontSize: '15px',
                        fontWeight: 900,
                        letterSpacing: '0.15em',
                        textTransform: 'uppercase',
                    }}>MERIDIAN</span>
                    <span style={{
                        fontSize: '8px',
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        color: 'var(--text-muted)',
                        border: '1px solid var(--border)',
                        padding: '2px 8px',
                        borderRadius: '3px',
                    }}>DECISION ENGINE</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button onClick={toggleTheme} className="theme-toggle" title="Toggle theme">
                        {theme === 'dark' ? '☀️' : '🌙'}
                    </button>
                    {phase !== 'idle' && (
                        <button onClick={() => { audioManager.stop(); setChatAgent(null); setChallengeInput(''); reset(); }} className="sadewa-btn">
                            New Decision
                        </button>
                    )}
                </div>
            </header>

            {/* ── Main ── */}
            <main className="main-content">
                {phase === 'idle' ? (
                    <div className="search-hero" style={{ position: 'relative' }}>
                        {/* Voice Orb — floating behind */}
                        <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -60%)',
                            width: 'min(400px, 80vw)',
                            height: 'min(400px, 80vw)',
                            zIndex: 0,
                            opacity: 0.7,
                        }}>
                            <VoicePoweredOrb hue={20} enableVoiceControl={isListening} />
                        </div>

                        {/* Search Content */}
                        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
                            <h1 className="search-hero__title" style={{ marginBottom: '0.5rem' }}>
                                <span>DECIDE</span>
                                <span className="highlight">SMARTER</span>
                            </h1>
                            <p style={{
                                fontSize: '14px',
                                fontWeight: 600,
                                color: 'var(--text-muted)',
                                letterSpacing: '0.15em',
                                textTransform: 'uppercase',
                                marginBottom: '2rem',
                            }}>
                                Three minds. One decision. Zero bias.
                            </p>
                            <p style={{
                                fontSize: '13px',
                                color: 'var(--text-secondary)',
                                fontWeight: 500,
                                maxWidth: '500px',
                                margin: '0 auto 2rem',
                                lineHeight: 1.6,
                            }}>
                                Ask any question. SABA researches, Mamba challenges, and Magistral delivers the verdict.
                            </p>
                        </div>

                        <SearchHero onSearch={(q: string) => { setIsListening(false); start(q); }} isLoading={isRunning} />
                    </div>
                ) : (
                    <div className="investigation-view">
                        {/* Query Header */}
                        <div className="animate-in" style={{ marginBottom: '2rem' }}>
                            <span className="prefix">
                                Decision Analysis // {isRunning ? 'Agents Active' : 'Complete'}
                            </span>
                            <h1 style={{
                                fontSize: 'clamp(1.5rem, 4vw, 2.5rem)',
                                lineHeight: 1.15,
                                textTransform: 'none',
                                letterSpacing: '-0.02em',
                            }}>
                                {query}
                            </h1>

                            <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                                {isRunning && (
                                    <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        fontSize: '10px',
                                        fontWeight: 800,
                                        color: '#fff',
                                        background: 'var(--accent)',
                                        padding: '5px 12px',
                                        letterSpacing: '0.1em',
                                        borderRadius: '4px',
                                    }}>
                                        <span className="pulse" style={{
                                            width: '6px', height: '6px',
                                            background: '#fff', borderRadius: '50%',
                                            display: 'inline-block',
                                        }} />
                                        AGENTS RESEARCHING
                                    </div>
                                )}

                                {currentSpeaker && (
                                    <div className="speaking-indicator">
                                        🔊 {currentSpeaker.toUpperCase()} SPEAKING
                                    </div>
                                )}

                                {!isRunning && phase === 'complete' && (
                                    <div style={{
                                        fontSize: '10px',
                                        fontWeight: 800,
                                        color: 'var(--text-muted)',
                                        letterSpacing: '0.08em',
                                    }}>
                                        ✓ COMPLETE IN {((duration || 0) / 1000).toFixed(1)}s
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Agent Cards */}
                        <AgentDashboard
                            agents={agents}
                            verdictData={verdictData}
                            currentSpeaker={currentSpeaker}
                            onChatAgent={(agent) => setChatAgent(agent)}
                        />

                        {/* Evidence Stream */}
                        {findings.length > 0 && (
                            <div style={{ marginTop: '2.5rem' }}>
                                <FindingsFeed findings={findings} />
                            </div>
                        )}

                        {/* Challenge the Verdict */}
                        {!isRunning && phase === 'complete' && verdictData && (
                            <div className="challenge-section" style={{
                                marginTop: '2rem',
                                padding: '1.25rem',
                                border: '1px solid var(--border)',
                                background: 'var(--bg-card)',
                            }}>
                                <div style={{
                                    fontSize: '9px',
                                    fontWeight: 900,
                                    letterSpacing: '0.2em',
                                    color: 'var(--accent)',
                                    marginBottom: '0.75rem',
                                    textTransform: 'uppercase',
                                }}>
                                    ⚡ CHALLENGE THE VERDICT
                                </div>
                                <form onSubmit={(e) => { e.preventDefault(); handleChallenge(); }} style={{
                                    display: 'flex',
                                    gap: '0.5rem',
                                }}>
                                    <input
                                        type="text"
                                        value={challengeInput}
                                        onChange={e => setChallengeInput(e.target.value)}
                                        placeholder="Push back — e.g. 'But what about their burn rate?'"
                                        style={{
                                            flex: 1,
                                            background: 'var(--bg-tertiary)',
                                            border: '1px solid var(--border)',
                                            padding: '0.6rem 1rem',
                                            fontSize: '13px',
                                            color: 'var(--text-primary)',
                                            fontFamily: 'inherit',
                                            outline: 'none',
                                        }}
                                    />
                                    <button
                                        type="submit"
                                        className="audio-btn audio-btn--primary"
                                        disabled={!challengeInput.trim() || isChallenging}
                                    >
                                        CHALLENGE
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* Report */}
                        {report && (
                            <div style={{ marginTop: '2.5rem' }}>
                                <ReportView markdown={report} duration={duration} />
                            </div>
                        )}

                        {/* Error */}
                        {error && (
                            <div style={{
                                marginTop: '1.5rem',
                                padding: '1rem 1.5rem',
                                border: '1px solid rgba(239, 68, 68, 0.3)',
                                background: 'rgba(239, 68, 68, 0.05)',
                                color: '#ef4444',
                                fontSize: '12px',
                                fontWeight: 600,
                                borderRadius: '6px',
                            }}>
                                ⚠ {error}
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* ── Agent Chat Panel (slide-in) ── */}
            {chatAgent && (
                <AgentChatPanel
                    agent={chatAgent}
                    query={query}
                    findings={findings}
                    onClose={() => setChatAgent(null)}
                />
            )}

            {/* ── Footer ── */}
            <footer style={{
                padding: '2rem 0',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: 'var(--text-muted)',
            }}>
                <span>© 2026 MERIDIAN — DECISION INTELLIGENCE PLATFORM</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span>POWERED BY</span>
                    <img src="/assets/mistral-logo.svg" alt="Mistral AI" style={{ height: '14px', opacity: 0.6 }} />
                    <span style={{ opacity: 0.3 }}>×</span>
                    <span>ELEVENLABS</span>
                </div>
            </footer>
        </div>
    );
}

export default App;
