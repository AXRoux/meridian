import React, { useEffect, useRef } from 'react';
import anime from 'animejs';

interface ConfidenceGaugeProps {
    confidence: number; // 0-100
    verdict: string;    // "PROCEED", "CAUTION", "AVOID", etc.
    size?: number;
}

export function ConfidenceGauge({ confidence, verdict, size = 140 }: ConfidenceGaugeProps) {
    const pathRef = useRef<SVGCircleElement>(null);
    const numberRef = useRef<HTMLSpanElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Determine color based on confidence level
    const getColor = (val: number) => {
        if (val >= 75) return '#10b981'; // green — high confidence
        if (val >= 50) return '#f59e0b'; // amber — moderate
        return '#ef4444';                // red — low confidence
    };

    const getLabel = (val: number) => {
        if (val >= 75) return 'HIGH CONFIDENCE';
        if (val >= 50) return 'MODERATE';
        return 'LOW CONFIDENCE';
    };

    const color = getColor(confidence);
    const radius = (size - 12) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (confidence / 100) * circumference;

    useEffect(() => {
        // Animate the ring fill
        if (pathRef.current) {
            anime({
                targets: pathRef.current,
                strokeDashoffset: [circumference, offset],
                easing: 'easeOutExpo',
                duration: 1800,
                delay: 300,
            });
        }

        // Animate the number counting up
        const counter = { val: 0 };
        anime({
            targets: counter,
            val: confidence,
            round: 1,
            easing: 'easeOutExpo',
            duration: 1800,
            delay: 300,
            update: () => {
                if (numberRef.current) {
                    numberRef.current.textContent = `${counter.val}`;
                }
            },
        });

        // Scale-in the container
        if (containerRef.current) {
            anime({
                targets: containerRef.current,
                scale: [0.8, 1],
                opacity: [0, 1],
                easing: 'easeOutElastic(1, .6)',
                duration: 1200,
            });
        }
    }, [confidence, circumference, offset]);

    return (
        <div
            ref={containerRef}
            className="confidence-gauge"
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.75rem',
                opacity: 0,
            }}
        >
            <div style={{ position: 'relative', width: size, height: size }}>
                <svg
                    width={size}
                    height={size}
                    viewBox={`0 0 ${size} ${size}`}
                    style={{ transform: 'rotate(-90deg)' }}
                >
                    {/* Background ring */}
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke="var(--border)"
                        strokeWidth="4"
                    />
                    {/* Animated progress ring */}
                    <circle
                        ref={pathRef}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference}
                        style={{
                            filter: `drop-shadow(0 0 6px ${color}40)`,
                        }}
                    />
                </svg>
                {/* Center text */}
                <div
                    style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <span
                        ref={numberRef}
                        style={{
                            fontSize: size * 0.28,
                            fontWeight: 900,
                            color: color,
                            lineHeight: 1,
                            fontFamily: 'inherit',
                        }}
                    >
                        0
                    </span>
                    <span
                        style={{
                            fontSize: '8px',
                            fontWeight: 800,
                            color: 'var(--text-muted)',
                            letterSpacing: '0.1em',
                            marginTop: '2px',
                        }}
                    >
                        / 100
                    </span>
                </div>
            </div>

            {/* Verdict label */}
            <div style={{ textAlign: 'center' }}>
                <div
                    style={{
                        fontSize: '11px',
                        fontWeight: 900,
                        letterSpacing: '0.15em',
                        textTransform: 'uppercase',
                        color,
                        marginBottom: '2px',
                    }}
                >
                    {verdict}
                </div>
                <div
                    style={{
                        fontSize: '8px',
                        fontWeight: 700,
                        letterSpacing: '0.12em',
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                    }}
                >
                    {getLabel(confidence)}
                </div>
            </div>
        </div>
    );
}
