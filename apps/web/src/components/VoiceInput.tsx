import React, { useState, useRef, useEffect } from 'react';
import anime from 'animejs';

interface VoiceInputProps {
    onTranscript: (text: string) => void;
    disabled?: boolean;
}

export function VoiceInput({ onTranscript, disabled }: VoiceInputProps) {
    const [isListening, setIsListening] = useState(false);
    const [interim, setInterim] = useState('');
    const recognitionRef = useRef<any>(null);
    const ringRef = useRef<HTMLDivElement>(null);
    const animRef = useRef<any>(null);

    useEffect(() => {
        // Check for Web Speech API support
        const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
        if (!SpeechRecognition) return;

        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
            let finalTranscript = '';
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }

            if (finalTranscript) {
                onTranscript(finalTranscript.trim());
                setInterim('');
                setIsListening(false);
            } else {
                setInterim(interimTranscript);
            }
        };

        recognition.onerror = () => {
            setIsListening(false);
            setInterim('');
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognitionRef.current = recognition;
    }, [onTranscript]);

    useEffect(() => {
        if (isListening && ringRef.current) {
            animRef.current = anime({
                targets: ringRef.current,
                scale: [1, 1.5],
                opacity: [0.6, 0],
                easing: 'easeOutSine',
                duration: 1200,
                loop: true,
            });
        } else if (animRef.current) {
            animRef.current.pause();
        }
    }, [isListening]);

    const toggle = () => {
        if (!recognitionRef.current) return;
        if (isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        } else {
            recognitionRef.current.start();
            setIsListening(true);
        }
    };

    return (
        <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            {/* Pulse ring */}
            <div
                ref={ringRef}
                style={{
                    position: 'absolute',
                    inset: -6,
                    borderRadius: '50%',
                    border: '2px solid var(--accent)',
                    opacity: 0,
                    pointerEvents: 'none',
                }}
            />

            <button
                onClick={toggle}
                disabled={disabled}
                aria-label={isListening ? 'Stop listening' : 'Speak your query'}
                style={{
                    width: 50,
                    height: 50,
                    borderRadius: '50%',
                    border: isListening ? '2px solid var(--accent)' : '1px solid var(--border)',
                    background: isListening ? 'var(--accent)' : 'var(--bg-secondary)',
                    color: isListening ? '#000' : 'var(--text-primary)',
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '20px',
                    transition: 'all 0.2s ease',
                }}
            >
                {isListening ? '■' : <img src="/assets/voxtral.png" alt="Voxtral" style={{ width: 28, height: 28, objectFit: 'contain' }} />}
            </button>

            {interim && (
                <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    marginTop: '0.75rem',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border)',
                    padding: '0.5rem 1rem',
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                    whiteSpace: 'nowrap',
                    fontWeight: 600,
                }}>
                    {interim}...
                </div>
            )}
        </div>
    );
}
