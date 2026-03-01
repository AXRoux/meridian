import React, { useState, useEffect, useRef, FormEvent } from 'react';
import anime from 'animejs';
import { VoiceInput } from './VoiceInput';

interface SearchHeroProps {
    onSearch: (query: string) => void;
    isLoading: boolean;
}

const HINTS = [
    'Investigate Mistral AI',
    'Research OpenAI competitive position',
    'Analyze Tesla for investment risks',
    'Anthropic partnership opportunities',
];

export function SearchHero({ onSearch, isLoading }: SearchHeroProps) {
    const [query, setQuery] = useState('');
    const [showSubmit, setShowSubmit] = useState(false);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const submitRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (titleRef.current) {
            const spans = titleRef.current.querySelectorAll('span');
            anime({
                targets: spans,
                translateY: [80, 0],
                opacity: [0, 1],
                easing: 'easeOutExpo',
                duration: 1200,
                delay: anime.stagger(200),
            });
        }

        if (containerRef.current) {
            anime({
                targets: containerRef.current,
                translateY: [30, 0],
                opacity: [0, 1],
                easing: 'easeOutExpo',
                duration: 800,
                delay: 800,
            });
        }
    }, []);

    // Submit button visibility is now driven by CSS transitions, no anime.js needed
    const isSubmitVisible = showSubmit || !!query.trim();

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (query.trim() && !isLoading) {
            onSearch(query.trim());
        }
    };

    const handleVoiceTranscript = (text: string) => {
        setQuery(text);
        if (text.trim()) {
            onSearch(text.trim());
        }
    };

    return (
        <div className="search-hero">
            <div>
                <span className="prefix" style={{ marginBottom: '2rem' }}>
                    Voice-Powered Intelligence Platform
                </span>
                <h1 ref={titleRef} className="search-hero__title">
                    <span style={{ opacity: 0 }}>Autonomous</span>
                    <span className="highlight" style={{ opacity: 0 }}>Intelligence</span>
                    <span style={{ opacity: 0 }}>Operations</span>
                </h1>
            </div>

            <div ref={containerRef} style={{ opacity: 0, width: '100%', maxWidth: '800px' }}>
                {/* Voice-first: mic is prominent center */}
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <VoiceInput onTranscript={handleVoiceTranscript} disabled={isLoading} />
                    <div style={{
                        marginTop: '1rem',
                        fontSize: '10px',
                        fontWeight: 800,
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.2em'
                    }}>
                        Tap to speak your query
                    </div>
                </div>

                {/* Text fallback — secondary */}
                <form
                    onSubmit={handleSubmit}
                    className="search-hero__input-wrapper"
                    onMouseEnter={() => setShowSubmit(true)}
                    onMouseLeave={() => { if (!query.trim()) setShowSubmit(false); }}
                >
                    <input
                        type="text"
                        className="search-hero__input"
                        placeholder="...or type your target here"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            if (e.target.value.trim()) setShowSubmit(true);
                        }}
                        onFocus={() => setShowSubmit(true)}
                        onBlur={() => { if (!query.trim()) setShowSubmit(false); }}
                        disabled={isLoading}
                        style={{ fontSize: '1.2rem' }}
                    />
                    <button
                        ref={submitRef}
                        type="submit"
                        className="search-hero__submit"
                        disabled={isLoading || !query.trim()}
                        style={{
                            width: isSubmitVisible ? '50px' : '0px',
                            opacity: isSubmitVisible ? 1 : 0,
                            marginLeft: isSubmitVisible ? '8px' : '0px',
                            overflow: 'hidden',
                            padding: 0,
                            border: 'none',
                            transition: 'width 0.35s cubic-bezier(0.23, 1, 0.32, 1), opacity 0.35s ease, margin-left 0.35s ease',
                            pointerEvents: isSubmitVisible ? 'auto' : 'none',
                        }}
                    >
                        ↗
                    </button>
                </form>

                <div style={{
                    marginTop: '1.5rem',
                    display: 'flex',
                    gap: '0.5rem',
                    justifyContent: 'center',
                    flexWrap: 'wrap'
                }}>
                    {HINTS.map((hint) => (
                        <button
                            key={hint}
                            onClick={() => { setQuery(hint); setShowSubmit(true); }}
                            style={{
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(255,255,255,0.08)',
                                color: 'rgba(255,255,255,0.35)',
                                padding: '0.5rem 1rem',
                                fontSize: '10px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                textTransform: 'uppercase',
                                transition: 'all 0.2s ease',
                            }}
                        >
                            {hint}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
