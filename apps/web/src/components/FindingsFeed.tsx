import React, { useEffect, useRef } from 'react';
import anime from 'animejs';

interface FindingItem {
    title: string;
    content: string;
    source?: string;
    agent: string;
}

interface FindingsFeedProps {
    findings: FindingItem[];
}

export function FindingsFeed({ findings }: FindingsFeedProps) {
    const listRef = useRef<HTMLDivElement>(null);
    const prevCount = useRef(0);

    useEffect(() => {
        if (listRef.current && findings.length > prevCount.current) {
            const items = listRef.current.querySelectorAll('.evidence-card');
            const targets = Array.from(items).slice(prevCount.current);

            anime({
                targets,
                translateX: [-20, 0],
                opacity: [0, 1],
                easing: 'easeOutExpo',
                duration: 500,
                delay: anime.stagger(80),
            });

            prevCount.current = findings.length;
        }
    }, [findings.length]);

    if (findings.length === 0) return null;

    // Split into pro and con
    const proFindings = findings.filter(f => f.agent === 'researcher');
    const conFindings = findings.filter(f => f.agent === 'counterpoint');

    return (
        <div>
            <span className="prefix" style={{ marginBottom: '1.5rem', display: 'block' }}>
                Evidence Analysis
            </span>

            <div ref={listRef} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {/* PRO Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: '#3b82f6',
                        letterSpacing: '0.15em',
                        textTransform: 'uppercase',
                        marginBottom: '0.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                    }}>
                        <img src="/assets/agent-research.png" alt="" style={{
                            width: '24px', height: '24px', borderRadius: '6px'
                        }} />
                        Supporting Evidence
                    </div>
                    {proFindings.map((f, i) => (
                        <div key={`pro-${i}`} className="evidence-card evidence-card--pro" style={{ opacity: 0 }}>
                            <div style={{
                                fontSize: '12px',
                                fontWeight: 700,
                                color: 'var(--text-primary)',
                                marginBottom: '0.4rem',
                            }}>
                                {f.title}
                            </div>
                            <p style={{
                                fontSize: '11px',
                                color: 'var(--text-secondary)',
                                fontWeight: 500,
                                lineHeight: 1.6,
                                margin: 0,
                            }}>
                                {f.content}
                            </p>
                            {f.source && (
                                <div style={{
                                    marginTop: '0.5rem',
                                    fontSize: '9px',
                                    color: 'var(--text-muted)',
                                    fontWeight: 600,
                                    fontStyle: 'italic',
                                }}>
                                    {f.source}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* CON Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: '#f59e0b',
                        letterSpacing: '0.15em',
                        textTransform: 'uppercase',
                        marginBottom: '0.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                    }}>
                        <img src="/assets/agent-counterpoint.png" alt="" style={{
                            width: '24px', height: '24px', borderRadius: '6px'
                        }} />
                        Risks & Counterpoints
                    </div>
                    {conFindings.map((f, i) => (
                        <div key={`con-${i}`} className="evidence-card evidence-card--con" style={{ opacity: 0 }}>
                            <div style={{
                                fontSize: '12px',
                                fontWeight: 700,
                                color: 'var(--text-primary)',
                                marginBottom: '0.4rem',
                            }}>
                                {f.title}
                            </div>
                            <p style={{
                                fontSize: '11px',
                                color: 'var(--text-secondary)',
                                fontWeight: 500,
                                lineHeight: 1.6,
                                margin: 0,
                            }}>
                                {f.content}
                            </p>
                            {f.source && (
                                <div style={{
                                    marginTop: '0.5rem',
                                    fontSize: '9px',
                                    color: 'var(--text-muted)',
                                    fontWeight: 600,
                                    fontStyle: 'italic',
                                }}>
                                    {f.source}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
