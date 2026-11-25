import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useReducedMotion } from '../hooks/useReducedMotion';

const WAVE_WIDTH = 1120;
const WAVE_STEPS = 48;

function sampleWavePath(
    midY: number,
    baseFreq: number,
    basePhase: number,
    baseAmp: number,
    energy: number,
    phase: number,
    sloshClock: number,
    sloshAmp: number,
    rippleFreq: number,
    rippleAmp: number,
    phaseSign: 1 | -1,
    sloshOffset: number,
): string {
    const pts: [number, number][] = [];
    for (let i = 0; i <= WAVE_STEPS; i++) {
        const u = i / WAVE_STEPS;
        const x = u * WAVE_WIDTH;
        const base = baseAmp * Math.sin(u * Math.PI * baseFreq + basePhase);
        const envelope = 0.45 + 0.55 * Math.sin(Math.PI * u);
        const slosh = sloshAmp * Math.cos(Math.PI * u + sloshOffset) * Math.sin(sloshClock - sloshOffset);
        const ripple = rippleAmp * Math.sin(u * Math.PI * rippleFreq + phaseSign * phase) * envelope;
        const y = midY + base + energy * (slosh + ripple);
        pts.push([x, y]);
    }

    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        d += ` Q ${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
    return d;
}

const REST_PRIMARY = sampleWavePath(17, 4, 0.4, 2.4, 0, 0, 0, 3.2, 6, 6.8, -1, 0);
const REST_SECONDARY = sampleWavePath(19, 5, 1.9, 1.8, 0, 0, 0, 2.6, 7.5, 5.4, 1, 0.55);

/** Scroll-reactive wave divider: scrolling jostles the surface, then damped sloshing settles back to calm. */
export const TopoDivider: React.FC<{ elevation?: string; className?: string }> = ({ elevation, className = '' }) => {
    const reduced = useReducedMotion();
    const containerRef = useRef<HTMLDivElement>(null);
    const primaryRef = useRef<SVGPathElement>(null);
    const secondaryRef = useRef<SVGPathElement>(null);

    useEffect(() => {
        if (reduced) return;
        const container = containerRef.current;
        if (!container) return;

        let inView = false;
        let rafId: number | null = null;
        let lastTime = 0;
        let lastScrollY = window.scrollY;
        let energy = 0;
        let travelVel = 0;
        let phase1 = 0;
        let phase2 = 0;
        let sloshClock = 0;

        const draw = (e: number) => {
            if (primaryRef.current) {
                primaryRef.current.setAttribute(
                    'd',
                    sampleWavePath(17, 4, 0.4, 2.4, e, phase1, sloshClock, 3.2, 6, 6.8, -1, 0),
                );
            }
            if (secondaryRef.current) {
                secondaryRef.current.setAttribute(
                    'd',
                    sampleWavePath(19, 5, 1.9, 1.8, e, phase2, sloshClock, 2.6, 7.5, 5.4, 1, 0.55),
                );
            }
        };

        const tick = (now: number) => {
            const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
            lastTime = now;

            phase1 += (4.4 + travelVel * 0.5) * dt;
            phase2 += (3.4 - travelVel * 0.38) * dt;
            sloshClock += 6.4 * dt;

            // Exponential damping settles the tub back to calm ~2.5s after scrolling stops.
            energy *= Math.exp(-1.45 * dt);
            travelVel *= Math.exp(-3.0 * dt);

            if (!inView || (energy < 0.004 && Math.abs(travelVel) < 0.05)) {
                energy = 0;
                travelVel = 0;
                draw(0);
                rafId = null;
                lastTime = 0;
                return;
            }

            draw(energy);
            rafId = window.requestAnimationFrame(tick);
        };

        const start = () => {
            if (rafId === null) {
                lastTime = 0;
                rafId = window.requestAnimationFrame(tick);
            }
        };

        const onScroll = () => {
            const currentY = window.scrollY;
            const dy = currentY - lastScrollY;
            lastScrollY = currentY;
            if (!inView || dy === 0) return;

            const impulse = Math.min(Math.abs(dy) * 0.022, 0.5);
            energy = Math.min(1, energy + impulse);
            travelVel = Math.max(-16, Math.min(16, travelVel + dy * 0.11));
            start();
        };

        const observer = new IntersectionObserver(
            entries => {
                inView = entries.some(e => e.isIntersecting);
                if (inView) {
                    lastScrollY = window.scrollY;
                }
            },
            { rootMargin: '120px 0px' },
        );
        observer.observe(container);
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', onScroll);
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, [reduced]);

    return (
        <div ref={containerRef} className={`relative mx-auto max-w-6xl px-5 sm:px-8 ${className}`} aria-hidden="true">
            <div className="relative flex items-center">
                <svg
                    viewBox="0 0 1120 34"
                    preserveAspectRatio="none"
                    className="h-[32px] w-full overflow-hidden text-ink/25"
                    fill="none"
                >
                    <path ref={primaryRef} d={REST_PRIMARY} stroke="currentColor" strokeWidth="1.25" />
                    <path
                        ref={secondaryRef}
                        d={REST_SECONDARY}
                        stroke="currentColor"
                        strokeWidth="0.8"
                        strokeDasharray="4 4"
                        opacity="0.65"
                    />
                </svg>
                {elevation && (
                    <span className="ml-3 shrink-0 font-mono text-[11px] tracking-[0.06em] text-muted">
                        {elevation}
                    </span>
                )}
            </div>
        </div>
    );
};

/**
 * Kinetic word-by-word heading entrance inspired by the SILAS Loop sketch.
 * Uses aria-label on the heading and aria-hidden spans so screen readers read plain text.
 */
export const KineticHeading: React.FC<{
    as?: 'h1' | 'h2' | 'h3';
    text: string;
    className?: string;
    immediate?: boolean;
}> = ({ as = 'h2', text, className = '', immediate = false }) => {
    const reduced = useReducedMotion();
    const headingRef = useRef<HTMLHeadingElement>(null);
    const [seen, setSeen] = useState(immediate);
    const words = text.split(' ');
    const Tag = as;

    useEffect(() => {
        if (seen || reduced) return;
        const el = headingRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setSeen(true);
            return;
        }
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 80 && rect.bottom > -80) {
            setSeen(true);
            return;
        }
        const observer = new IntersectionObserver(
            entries => {
                if (entries.some(e => e.isIntersecting)) {
                    setSeen(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '80px 0px', threshold: 0 },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [seen, reduced]);

    if (reduced) {
        return <Tag className={className}>{text}</Tag>;
    }

    return (
        <Tag ref={headingRef} className={className} aria-label={text}>
            <span aria-hidden="true" className="inline">
                {words.map((word, idx) => (
                    <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
                        <motion.span
                            className="inline-block"
                            initial={{ y: '65%', opacity: 0 }}
                            animate={seen ? { y: '0%', opacity: 1 } : { y: '65%', opacity: 0 }}
                            transition={{
                                duration: 0.5,
                                delay: Math.min(idx * 0.035, 0.3),
                                ease: [0.16, 1, 0.3, 1],
                            }}
                        >
                            {word}
                        </motion.span>
                        {idx < words.length - 1 ? '\u00A0' : ''}
                    </span>
                ))}
            </span>
        </Tag>
    );
};

/**
 * Spring-weighted card wrapper inspired by the Color-Attraction Generator and Physics Clock.
 * Subtly pulls toward the pointer on desktop and settles back with spring physics; static on touch or reduced motion.
 */
export const MagneticCard: React.FC<{
    children: React.ReactNode;
    className?: string;
    strength?: number;
}> = ({ children, className = '', strength = 5 }) => {
    const reduced = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);
    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const x = useSpring(rawX, { stiffness: 260, damping: 22, mass: 0.6 });
    const y = useSpring(rawY, { stiffness: 260, damping: 22, mass: 0.6 });

    const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        rawX.set(nx * strength * 2);
        rawY.set(ny * strength * 2 - 2);
    };

    const onLeave = () => {
        rawX.set(0);
        rawY.set(0);
    };

    if (reduced) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            ref={ref}
            style={{ x, y }}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            whileTap={{ scale: 0.992 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className={className}
        >
            {children}
        </motion.div>
    );
};
