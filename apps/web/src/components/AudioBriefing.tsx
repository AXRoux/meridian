import React, { useState, useRef, useEffect, useCallback } from 'react';
import anime from 'animejs';

interface AudioBriefingProps {
    reportText: string | null;
    autoPlay?: boolean;
}

export function AudioBriefing({ reportText, autoPlay = false }: AudioBriefingProps) {
    const [status, setStatus] = useState<'idle' | 'generating' | 'playing' | 'done' | 'error'>('idle');
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const audioRef = useRef<HTMLAudioElement>(null);
    const barsRef = useRef<HTMLDivElement>(null);
    const animRef = useRef<any>(null);

    const generateBriefing = useCallback(async () => {
        if (!reportText) return;
        setStatus('generating');

        try {
            // Condense report into a spoken summary (strip markdown)
            const spokenText = reportText
                .replace(/#{1,6}\s/g, '')        // Remove headers
                .replace(/\*\*/g, '')              // Remove bold
                .replace(/\*/g, '')                // Remove italic
                .replace(/`[^`]*`/g, '')           // Remove code
                .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // Links → text
                .replace(/[-*]\s/g, '. ')          // Bullets → sentences
                .replace(/\n{2,}/g, '. ')          // Paragraphs → pauses
                .replace(/\n/g, ' ')               // Newlines → spaces
                .trim()
                .slice(0, 3000);                   // ElevenLabs limit

            const response = await fetch('/api/briefing-audio', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: spokenText }),
            });

            if (!response.ok) throw new Error(`TTS failed: ${response.status}`);

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setAudioUrl(url);
            setStatus('playing');
        } catch (err) {
            console.error('Audio briefing error:', err);
            setStatus('error');
        }
    }, [reportText]);

    // Auto-play when URL is set
    useEffect(() => {
        if (audioUrl && audioRef.current && status === 'playing') {
            audioRef.current.play().catch(() => setStatus('done'));
        }
    }, [audioUrl, status]);

    // Auto-generate if autoPlay
    useEffect(() => {
        if (autoPlay && reportText && status === 'idle') {
            generateBriefing();
        }
    }, [autoPlay, reportText, status, generateBriefing]);

    // Animate bars while playing
    useEffect(() => {
        if (status === 'playing' && barsRef.current) {
            const bars = barsRef.current.children;
            animRef.current = anime({
                targets: bars,
                scaleY: () => anime.random(0.3, 1),
                easing: 'easeInOutSine',
                duration: 400,
                delay: anime.stagger(80),
                loop: true,
                direction: 'alternate',
            });
        } else if (animRef.current) {
            animRef.current.pause();
        }
    }, [status]);

    const handleEnded = () => {
        setStatus('done');
    };

    if (!reportText) return null;

    return (
        <div style={{
            border: '1px solid var(--border)',
            background: 'var(--bg-secondary)',
            padding: '1.5rem 2rem',
            marginTop: '2rem',
        }}>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem'
            }}>
                <div>
                    <div style={{
                        fontSize: '9px',
                        fontWeight: 900,
                        textTransform: 'uppercase',
                        letterSpacing: '0.15em',
                        color: 'var(--accent)',
                        marginBottom: '0.25rem'
                    }}>
                        / Audio Intelligence Briefing
                    </div>
                    <div style={{
                        fontSize: '11px',
                        color: 'var(--text-secondary)',
                        fontWeight: 600
                    }}>
                        {status === 'idle' && 'Generate a spoken executive summary'}
                        {status === 'generating' && 'Synthesizing voice via ElevenLabs...'}
                        {status === 'playing' && 'Broadcasting intelligence briefing...'}
                        {status === 'done' && 'Briefing complete'}
                        {status === 'error' && 'Voice synthesis failed'}
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {/* Waveform bars */}
                    {status === 'playing' && (
                        <div ref={barsRef} style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '24px' }}>
                            {[...Array(8)].map((_, i) => (
                                <div key={i} style={{
                                    width: '3px',
                                    height: '24px',
                                    background: 'var(--accent)',
                                    transformOrigin: 'bottom',
                                    borderRadius: '1px',
                                }} />
                            ))}
                        </div>
                    )}

                    {status === 'generating' && (
                        <div className="pulse" style={{
                            width: '32px', height: '32px',
                            background: 'var(--accent)',
                            borderRadius: '50%',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '14px'
                        }}>
                            🔊
                        </div>
                    )}

                    {(status === 'idle' || status === 'done' || status === 'error') && (
                        <button
                            onClick={generateBriefing}
                            className="sadewa-btn"
                            style={{ padding: '0.5rem 1rem', fontSize: '10px' }}
                        >
                            {status === 'done' ? 'Replay' : status === 'error' ? 'Retry' : 'Listen'}
                        </button>
                    )}
                </div>
            </div>

            <audio
                ref={audioRef}
                src={audioUrl || undefined}
                onEnded={handleEnded}
                style={{ display: 'none' }}
            />
        </div>
    );
}
