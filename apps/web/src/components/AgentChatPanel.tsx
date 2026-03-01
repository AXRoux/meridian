import React, { useState, useRef, useEffect } from 'react';
import anime from 'animejs';
import type { AgentRole, Finding } from '@meridian/shared';
import { audioManager } from '../lib/audioManager';

const AGENT_INFO: Record<AgentRole, { name: string; color: string; avatar: string }> = {
    researcher: { name: 'SABA', color: '#3b82f6', avatar: '/assets/saba.png' },
    counterpoint: { name: 'Mamba', color: '#f59e0b', avatar: '/assets/mamba.png' },
    verdict: { name: 'Magistral', color: '#10b981', avatar: '/assets/magistral.png' },
};

interface Message {
    id: number;
    role: 'user' | 'agent';
    content: string;
}

interface AgentChatPanelProps {
    agent: AgentRole;
    query: string;
    findings: Finding[];
    onClose: () => void;
}

let msgIdCounter = 0;

export function AgentChatPanel({ agent, query, findings, onClose }: AgentChatPanelProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const recognitionRef = useRef<any>(null);
    const abortRef = useRef<AbortController | null>(null);
    const messagesRef = useRef<Message[]>([]); // mirrors state for async access
    const info = AGENT_INFO[agent];

    // Keep messagesRef in sync
    useEffect(() => {
        messagesRef.current = messages;
    }, [messages]);

    // Animate panel in
    useEffect(() => {
        if (panelRef.current) {
            anime({
                targets: panelRef.current,
                translateX: ['100%', '0%'],
                opacity: [0, 1],
                easing: 'easeOutExpo',
                duration: 500,
            });
        }
        inputRef.current?.focus();

        // Greeting message
        const greetingId = ++msgIdCounter;
        setMessages([{
            id: greetingId,
            role: 'agent',
            content: `I'm ${info.name}. Ask me anything about this decision — I'll respond from my perspective.`,
        }]);

        // Cleanup on unmount: abort only chat-initiated requests
        return () => {
            abortRef.current?.abort();
        };
    }, [info.name]);

    // Auto-scroll when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    // Setup Web Speech API
    useEffect(() => {
        const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
        if (!SpeechRecognition) return;

        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        recognition.maxAlternatives = 1;

        recognition.onresult = (event: any) => {
            const transcript = event.results[0]?.[0]?.transcript;
            if (transcript?.trim()) {
                doSendMessage(transcript.trim());
            }
            setIsListening(false);
        };

        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        recognitionRef.current = recognition;

        return () => {
            recognition.abort();
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Core send function — NOT wrapped in useCallback to avoid stale closures
    const doSendMessage = async (text: string) => {
        if (!text.trim() || isTyping) return;

        // Cancel any previous in-flight request
        abortRef.current?.abort();
        const abort = new AbortController();
        abortRef.current = abort;

        // Stop any ongoing audio
        audioManager.stop();
        setIsSpeaking(false);

        const userMsg: Message = { id: ++msgIdCounter, role: 'user', content: text.trim() };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsTyping(true);

        try {
            const currentMessages = [...messagesRef.current, userMsg];

            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    agent,
                    message: text.trim(),
                    context: {
                        query,
                        findings: findings.slice(0, 6),
                        previousMessages: currentMessages.slice(-6).map(m => ({
                            role: m.role === 'user' ? 'user' : 'assistant',
                            content: m.content,
                        })),
                    },
                }),
                signal: abort.signal,
            });

            if (abort.signal.aborted) return;

            const data = await res.json();
            if (data.reply && !abort.signal.aborted) {
                setMessages(prev => [...prev, { id: ++msgIdCounter, role: 'agent', content: data.reply }]);
                setIsTyping(false);

                // Speak the reply (audio manager handles deduplication)
                setIsSpeaking(true);
                await audioManager.speak(data.reply, agent, false);
                setIsSpeaking(false);
            }
        } catch (err: any) {
            if (err.name !== 'AbortError') {
                setMessages(prev => [...prev, {
                    id: ++msgIdCounter, role: 'agent',
                    content: 'Connection error. Please try again.',
                }]);
            }
        } finally {
            if (!abort.signal.aborted) {
                setIsTyping(false);
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        doSendMessage(input);
    };

    const toggleVoice = () => {
        if (!recognitionRef.current) return;
        if (isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        } else {
            // Stop any playing audio before listening
            audioManager.stop();
            setIsSpeaking(false);
            recognitionRef.current.start();
            setIsListening(true);
        }
    };

    const handleClose = () => {
        // Stop everything on close
        audioManager.stop();
        abortRef.current?.abort();
        if (recognitionRef.current) {
            try { recognitionRef.current.abort(); } catch { /* ok */ }
        }

        if (panelRef.current) {
            anime({
                targets: panelRef.current,
                translateX: ['0%', '100%'],
                opacity: [1, 0],
                easing: 'easeInExpo',
                duration: 300,
                complete: onClose,
            });
        } else {
            onClose();
        }
    };

    return (
        <div
            ref={panelRef}
            className="agent-chat-panel"
            style={{
                position: 'fixed',
                top: 0,
                right: 0,
                width: '420px',
                maxWidth: '100vw',
                height: '100vh',
                background: 'var(--bg-primary)',
                borderLeft: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                zIndex: 1000,
                opacity: 0,
                boxShadow: '-8px 0 30px rgba(0,0,0,0.2)',
            }}
        >
            {/* Header */}
            <div style={{
                padding: '1rem 1.25rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                flexShrink: 0,
            }}>
                <img src={info.avatar} alt={info.name} style={{
                    width: 36, height: 36, objectFit: 'cover',
                    border: `1px solid ${info.color}`,
                }} />
                <div style={{ flex: 1 }}>
                    <div style={{
                        fontSize: '13px',
                        fontWeight: 900,
                        letterSpacing: '0.1em',
                        color: info.color,
                    }}>{info.name}</div>
                    <div style={{
                        fontSize: '9px',
                        fontWeight: 700,
                        color: isSpeaking ? info.color : 'var(--text-muted)',
                        letterSpacing: '0.1em',
                        transition: 'color 0.3s',
                    }}>{isSpeaking ? '● SPEAKING' : isTyping ? '● THINKING' : 'CONVERSATIONAL MODE '}</div>
                </div>
                <button
                    onClick={handleClose}
                    style={{
                        background: 'none',
                        border: '1px solid var(--border)',
                        color: 'var(--text-muted)',
                        width: 32,
                        height: 32,
                        cursor: 'pointer',
                        fontSize: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s',
                    }}
                >
                    ✕
                </button>
            </div>

            {/* Messages */}
            <div style={{
                flex: 1,
                overflowY: 'auto',
                padding: '1rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
            }}>
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className="chat-bubble"
                        style={{
                            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                            maxWidth: '85%',
                            padding: '0.75rem 1rem',
                            borderRadius: msg.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                            background: msg.role === 'user'
                                ? 'var(--accent)'
                                : 'var(--bg-tertiary)',
                            color: msg.role === 'user' ? '#fff' : 'var(--text-secondary)',
                            fontSize: '13px',
                            lineHeight: 1.6,
                            fontWeight: 500,
                            /* NO opacity:0 — bubbles are always visible */
                        }}
                    >
                        {msg.role === 'agent' && (
                            <div style={{
                                fontSize: '8px',
                                fontWeight: 800,
                                letterSpacing: '0.15em',
                                color: info.color,
                                marginBottom: '4px',
                            }}>{info.name}</div>
                        )}
                        {msg.content}
                    </div>
                ))}

                {isTyping && (
                    <div style={{
                        alignSelf: 'flex-start',
                        padding: '0.75rem 1rem',
                        background: 'var(--bg-tertiary)',
                        borderRadius: '12px 12px 12px 2px',
                        fontSize: '13px',
                        color: 'var(--text-muted)',
                    }}>
                        <span className="typing-dots">
                            <span>●</span><span>●</span><span>●</span>
                        </span>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form
                onSubmit={handleSubmit}
                style={{
                    padding: '1rem 1.25rem',
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    gap: '0.5rem',
                    flexShrink: 0,
                }}
            >
                <button
                    type="button"
                    onClick={toggleVoice}
                    style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        border: isListening ? `2px solid ${info.color}` : '1px solid var(--border)',
                        background: isListening ? info.color : 'var(--bg-secondary)',
                        color: isListening ? '#fff' : 'var(--text-primary)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: isListening ? '12px' : '16px',
                        flexShrink: 0,
                        transition: 'all 0.2s',
                    }}
                >
                    {isListening ? '■' : <img src="/assets/voxtral.png" alt="mic" style={{ width: 20, height: 20, objectFit: 'contain' }} />}
                </button>
                <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder={`Ask ${info.name}...`}
                    disabled={isTyping}
                    style={{
                        flex: 1,
                        background: 'var(--bg-tertiary)',
                        border: '1px solid var(--border)',
                        padding: '0.5rem 1rem',
                        borderRadius: 0,
                        fontSize: '13px',
                        color: 'var(--text-primary)',
                        fontFamily: 'inherit',
                        outline: 'none',
                    }}
                />
                <button
                    type="submit"
                    disabled={!input.trim() || isTyping}
                    style={{
                        width: 40,
                        height: 40,
                        border: 'none',
                        background: input.trim() && !isTyping ? 'var(--accent)' : 'var(--bg-tertiary)',
                        color: '#fff',
                        cursor: input.trim() && !isTyping ? 'pointer' : 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                        flexShrink: 0,
                        transition: 'all 0.2s',
                    }}
                >
                    ↗
                </button>
            </form>
        </div>
    );
}
