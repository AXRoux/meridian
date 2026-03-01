import React, { useState, useRef, useCallback } from 'react';
import Markdown from 'react-markdown';

interface ReportViewProps {
    markdown: string;
    duration: number | null;
}

type AudioState = 'idle' | 'loading' | 'playing' | 'paused';

export function ReportView({ markdown, duration }: ReportViewProps) {
    const [audioState, setAudioState] = useState<AudioState>('idle');
    const [copied, setCopied] = useState(false);
    const [progress, setProgress] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioUrlRef = useRef<string | null>(null);
    const rafRef = useRef<number | undefined>(undefined);

    const updateProgress = useCallback(() => {
        if (audioRef.current && audioRef.current.duration) {
            setProgress(audioRef.current.currentTime / audioRef.current.duration);
        }
        if (audioState === 'playing') {
            rafRef.current = requestAnimationFrame(updateProgress);
        }
    }, [audioState]);

    const loadAndPlay = async () => {
        // If we already have audio loaded, just play it
        if (audioUrlRef.current && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play();
            setAudioState('playing');
            rafRef.current = requestAnimationFrame(updateProgress);
            return;
        }

        setAudioState('loading');
        try {
            const summaryMatch = markdown.match(/## Executive Summary\s*([\s\S]*?)(?=##|$)/);
            const textToSpeak = summaryMatch?.[1]?.trim() || markdown.slice(0, 1000);

            const res = await fetch('/api/briefing-audio', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: textToSpeak, agent: 'verdict', isFirst: false }),
            });

            if (!res.ok) throw new Error('TTS failed');

            const blob = await res.blob();
            audioUrlRef.current = URL.createObjectURL(blob);

            if (audioRef.current) {
                audioRef.current.src = audioUrlRef.current;
                audioRef.current.play();
                setAudioState('playing');
                rafRef.current = requestAnimationFrame(updateProgress);
            }
        } catch (err) {
            console.error('Briefing audio failed:', err);
            setAudioState('idle');
        }
    };

    const handlePlayPause = () => {
        if (audioState === 'idle' || audioState === 'loading') {
            loadAndPlay();
        } else if (audioState === 'playing' && audioRef.current) {
            audioRef.current.pause();
            setAudioState('paused');
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        } else if (audioState === 'paused' && audioRef.current) {
            audioRef.current.play();
            setAudioState('playing');
            rafRef.current = requestAnimationFrame(updateProgress);
        }
    };

    const handleRestart = () => {
        if (audioRef.current && audioUrlRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play();
            setAudioState('playing');
            setProgress(0);
            rafRef.current = requestAnimationFrame(updateProgress);
        } else {
            loadAndPlay();
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(markdown);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const playIcon = audioState === 'loading' ? (
        <span className="spin-slow" style={{ display: 'inline-block' }}>◌</span>
    ) : audioState === 'playing' ? (
        <span style={{ fontSize: '11px', letterSpacing: '2px' }}>❚❚</span>
    ) : (
        <span>▶</span>
    );

    const playLabel = audioState === 'loading' ? 'GENERATING'
        : audioState === 'playing' ? 'PAUSE'
            : audioState === 'paused' ? 'RESUME'
                : 'PLAY BRIEFING';

    return (
        <div className="report-section">
            <div className="report-section__header">
                <div className="report-section__title">
                    Intelligence Dossier
                    {duration && (
                        <span style={{ fontWeight: 400, marginLeft: 12, color: 'var(--text-muted)' }}>
                            Generated in {(duration / 1000).toFixed(1)}s
                        </span>
                    )}
                </div>

                {/* ── Audio Controls ── */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {/* Play/Pause */}
                    <button
                        className="audio-btn audio-btn--primary"
                        onClick={handlePlayPause}
                        disabled={audioState === 'loading'}
                        title={playLabel}
                    >
                        {playIcon}
                        <span>{playLabel}</span>
                    </button>

                    {/* Restart — only visible once audio has been loaded */}
                    {(audioState === 'playing' || audioState === 'paused') && (
                        <button
                            className="audio-btn audio-btn--icon"
                            onClick={handleRestart}
                            title="Restart"
                        >
                            ↺
                        </button>
                    )}

                    {/* Divider */}
                    <div style={{
                        width: '1px',
                        height: '20px',
                        background: 'var(--border)',
                        margin: '0 6px',
                    }} />

                    {/* Copy */}
                    <button
                        className="audio-btn audio-btn--secondary"
                        onClick={handleCopy}
                        title="Copy report"
                    >
                        {copied ? '✓' : '⎘'}
                        <span>{copied ? 'COPIED' : 'COPY'}</span>
                    </button>
                </div>
            </div>

            {/* ── Progress Bar ── */}
            {audioState !== 'idle' && (
                <div style={{
                    height: '2px',
                    background: 'var(--border)',
                    margin: '0 0 1.5rem',
                    overflow: 'hidden',
                }}>
                    <div style={{
                        height: '100%',
                        width: `${progress * 100}%`,
                        background: 'var(--accent)',
                        transition: audioState === 'loading' ? 'none' : 'width 0.1s linear',
                    }} />
                </div>
            )}

            <div className="report-view">
                <Markdown>{markdown}</Markdown>
            </div>

            <audio
                ref={audioRef}
                onEnded={() => {
                    setAudioState('idle');
                    setProgress(0);
                    if (rafRef.current) cancelAnimationFrame(rafRef.current);
                }}
                style={{ display: 'none' }}
            />
        </div>
    );
}
