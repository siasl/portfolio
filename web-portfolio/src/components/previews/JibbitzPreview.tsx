import React, { useId, useRef } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { Check, Download } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStepLoop } from '../../hooks/useStepLoop';

// Colors sampled from jibbitz.silashowe.com.
const UI = { page: '#FFF8EC', controls: '#FFF1D6', preview: '#FFE4EA', yellow: '#FFCB2F', outline: '#F59E0B' };
const PALETTE = [
    { name: 'Black', top: '#1F1F1F', side: '#0B0B0B' },
    { name: 'Red', top: '#B4432B', side: '#7E2E1D' },
    { name: 'White', top: '#FFFFFF', side: '#C9C9C9' },
    { name: 'Backing', top: '#E8EAEE', side: '#B4B9C2' },
];
const CHECKER = 'repeating-conic-gradient(#E4E6EC 0% 25%, #FFFFFF 0% 50%) 0 0 / 10px 10px';
const EASE = [0.16, 1, 0.3, 1] as const;

// Timeline in ms: choose file, image loads, reduce to 4 colors, 3D preview, export.
const STEPS = [900, 1100, 1800, 2000, 2000];
const REST = 4;

const Cross: React.FC<{ fill: string }> = ({ fill }) => (
    <g fill={fill}>
        <rect x="-7" y="-22" width="14" height="44" />
        <rect x="-22" y="-7" width="44" height="14" />
    </g>
);

/** The sample charm: soft gradients in the original, four flat regions once processed. */
const Badge: React.FC<{ processed?: boolean; uid: string }> = ({ processed, uid }) => (
    <svg viewBox="-50 -50 100 100" className="h-full w-full" aria-hidden="true">
        {!processed && (
            <defs>
                <radialGradient id={`${uid}-ring`} cx="40%" cy="35%" r="70%">
                    <stop offset="0%" stopColor="#4A4A4A" />
                    <stop offset="100%" stopColor="#0F0F0F" />
                </radialGradient>
                <radialGradient id={`${uid}-red`} cx="38%" cy="32%" r="75%">
                    <stop offset="0%" stopColor="#D9603F" />
                    <stop offset="100%" stopColor="#962F1B" />
                </radialGradient>
            </defs>
        )}
        <circle r="44" fill={processed ? PALETTE[0].top : `url(#${uid}-ring)`} />
        <circle r="34" fill={processed ? PALETTE[1].top : `url(#${uid}-red)`} />
        <Cross fill={processed ? '#FFFFFF' : '#F4F1EC'} />
        {processed && <circle r="45.5" fill="none" stroke={UI.outline} strokeWidth="1.5" />}
    </svg>
);

/** Raised color regions sit 0.8 mm above a 1.8 mm backing, with the Crocs stem underneath. */
const Charm3D: React.FC<{ still?: boolean }> = ({ still }) => {
    const disc = (dy: number, children: React.ReactNode) => (
        <g key={dy} transform={`translate(0 ${dy}) scale(1 0.55)`}>{children}</g>
    );
    const raised = (shade: 'top' | 'side') => (
        <>
            <circle r="44" fill={PALETTE[0][shade]} />
            <circle r="34" fill={PALETTE[1][shade]} />
            <Cross fill={PALETTE[2][shade]} />
        </>
    );

    return (
        <svg viewBox="-62 -38 124 98" className="h-full w-full" aria-hidden="true">
            <ellipse cx="0" cy="54" rx="30" ry="5" fill="rgba(28,27,25,0.12)" />
            <ellipse cx="0" cy="50" rx="17" ry="5.5" fill={PALETTE[3].side} />
            <rect x="-17" y="46" width="34" height="4" fill={PALETTE[3].side} />
            <ellipse cx="0" cy="46" rx="17" ry="5.5" fill={PALETTE[3].top} />
            <rect x="-8" y="18" width="16" height="28" fill={PALETTE[3].side} />
            <rect x="-3" y="18" width="4" height="28" fill="#D3D7DD" />

            {[7, 6, 5, 4, 3, 2, 1].map(d => disc(d, <circle r="46" fill={PALETTE[3].side} />))}
            {disc(0, <circle r="46" fill={PALETTE[3].top} />)}

            <motion.g initial={still ? false : { y: 7, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, delay: 0.15, ease: EASE }}>
                {[1, 2, 3, 4].map(d => disc(-d, raised('side')))}
                {disc(-5, raised('top'))}
            </motion.g>
        </svg>
    );
};

const Field: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <div>
        <div className="text-[7.5px] font-bold uppercase leading-tight tracking-wide">{label}</div>
        <div className="mt-0.5 rounded-md border-[1.5px] border-ink bg-white px-1.5 py-0.5 text-[10px]">{value}</div>
    </div>
);

export const JibbitzPreview: React.FC<{ className?: string; scale?: string }> = ({
    className = 'aspect-[16/11]',
    scale = 'scale-[0.58] sm:scale-[0.95] md:scale-[0.74] lg:scale-[0.96] xl:scale-[1.04]',
}) => {
    const uid = useId().replace(/:/g, '');
    const rootRef = useRef<HTMLDivElement>(null);
    const inView = useInView(rootRef, { amount: 0.25 });
    const reduced = useReducedMotion();
    const step = useStepLoop(STEPS, inView, reduced, REST, REST);

    const hasFile = step >= 1;
    const processed = step >= 2;
    const show3D = step >= 3;
    const exported = step === 4;
    const act = show3D ? 2 : 1;

    return (
        <div ref={rootRef} className={`relative overflow-hidden rounded-lg bg-[#EAE3D5] ${className}`}>
            <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6">
                <div className={`flex w-[496px] shrink-0 origin-center flex-col items-center gap-3 ${scale}`}>
                    <div className="w-full overflow-hidden rounded-xl bg-white text-ink shadow-md ring-1 ring-black/10">
                        <div className="flex items-center gap-2 border-b border-black/10 bg-[#EEF1F4] px-3 py-2">
                            <div className="flex gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-black/20" />
                                <span className="h-2.5 w-2.5 rounded-full bg-black/20" />
                                <span className="h-2.5 w-2.5 rounded-full bg-black/20" />
                            </div>
                            <div className="flex-1 truncate rounded-sm bg-white px-3 py-1 font-mono text-[10px] text-muted">
                                jibbitz.silashowe.com
                            </div>
                        </div>

                        <div className="px-3 pb-3 pt-2.5" style={{ backgroundColor: UI.page }}>
                            <div className="font-display text-[15px] font-black uppercase leading-none tracking-tight">
                                Jibbitz 3D Generator
                            </div>

                            <div className="mt-2.5 grid h-[218px] grid-cols-[176px_1fr] gap-2.5">
                                <div className="flex flex-col gap-2 rounded-xl border-2 border-ink p-2.5" style={{ backgroundColor: UI.controls }}>
                                    <div>
                                        <div className="text-[7.5px] font-bold uppercase tracking-wide">Image</div>
                                        <div className="mt-0.5 flex items-center gap-1.5 rounded-lg border-[1.5px] border-ink bg-white p-0.5">
                                            <motion.span
                                                className="shrink-0 rounded-md border border-ink px-1.5 py-0.5 text-[9px] font-bold"
                                                style={{ backgroundColor: UI.yellow }}
                                                animate={step === 1 ? { scale: [1, 0.9, 1] } : { scale: 1 }}
                                                transition={{ duration: 0.3 }}
                                            >
                                                Choose File
                                            </motion.span>
                                            <span className="truncate text-[9.5px]">{hasFile ? 'jib-sample.png' : 'No file chosen'}</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-1.5">
                                        <Field label="Colors" value="4" />
                                        <Field label="Base mm" value="1.8" />
                                        <Field label="Color mm" value="0.8" />
                                    </div>

                                    <motion.div
                                        className="rounded-lg border-[1.5px] border-ink py-1 text-center text-[10px] font-bold transition-colors duration-300"
                                        style={{ backgroundColor: step === 2 ? UI.yellow : '#FFFFFF' }}
                                        animate={step === 2 ? { scale: [1, 0.94, 1] } : { scale: 1 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        Reduce Colors
                                    </motion.div>

                                    <div className="mt-auto">
                                        <div className="text-[7.5px] font-bold uppercase tracking-wide">Export</div>
                                        <div className="mt-0.5 grid grid-cols-2 gap-1.5">
                                            <div className="flex items-center justify-center gap-1 rounded-lg border-[1.5px] border-ink bg-white py-1 text-[10px] font-bold">
                                                <Download size={10} strokeWidth={2.5} aria-hidden="true" /> STL
                                            </div>
                                            <motion.div
                                                className={`flex items-center justify-center gap-1 rounded-lg border-[1.5px] border-ink py-1 text-[10px] font-bold transition-colors duration-300 ${exported ? 'bg-ink text-white' : 'bg-white'}`}
                                                animate={exported && !reduced ? { scale: [1, 0.92, 1] } : { scale: 1 }}
                                                transition={{ duration: 0.3 }}
                                            >
                                                {exported ? <Check size={10} strokeWidth={3} aria-hidden="true" /> : <Download size={10} strokeWidth={2.5} aria-hidden="true" />}
                                                {exported ? 'Saved' : '3MF'}
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>

                                <div className="relative overflow-hidden rounded-xl border-2 border-ink p-2.5" style={{ backgroundColor: UI.preview }}>
                                    <AnimatePresence mode="wait" initial={false}>
                                        {show3D ? (
                                            <motion.div
                                                key="3d"
                                                className="flex h-full flex-col"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                transition={{ duration: 0.3 }}
                                            >
                                                <div className="font-display text-[11px] font-black uppercase leading-none">3D Preview</div>
                                                <div className="mt-1.5 min-h-0 flex-1 rounded-lg border-[1.5px] border-ink bg-white p-1">
                                                    <Charm3D still={reduced} />
                                                </div>
                                                <div className="mt-1.5 flex justify-between font-mono text-[9px] text-ink/80">
                                                    <span>Base 1.8 mm</span>
                                                    <span>Color +0.8 mm</span>
                                                    <span>Crocs stem</span>
                                                </div>
                                            </motion.div>
                                        ) : (
                                            <motion.div
                                                key="2d"
                                                className="flex h-full flex-col"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                transition={{ duration: 0.3 }}
                                            >
                                                <div className="grid grid-cols-2 gap-2 font-display text-[11px] font-black uppercase leading-none">
                                                    <span>Original</span>
                                                    <span>Processed</span>
                                                </div>
                                                <div className="mt-1.5 grid grid-cols-2 gap-2">
                                                    {[false, true].map(isProcessed => {
                                                        const visible = isProcessed ? processed : hasFile;
                                                        return (
                                                            <div
                                                                key={String(isProcessed)}
                                                                className="aspect-square overflow-hidden rounded-lg border-[1.5px] border-ink p-2"
                                                                style={{ background: CHECKER }}
                                                            >
                                                                <AnimatePresence>
                                                                    {visible && (
                                                                        <motion.div
                                                                            className="h-full w-full"
                                                                            initial={{ opacity: 0, scale: 0.92 }}
                                                                            animate={{ opacity: 1, scale: 1 }}
                                                                            exit={{ opacity: 0 }}
                                                                            transition={{ duration: 0.4, ease: EASE }}
                                                                        >
                                                                            <Badge processed={isProcessed} uid={uid} />
                                                                        </motion.div>
                                                                    )}
                                                                </AnimatePresence>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                                <div className="mt-2 flex items-center gap-1.5 text-[9px] font-semibold">
                                                    {PALETTE.map((c, i) => (
                                                        <motion.span
                                                            key={c.name}
                                                            className="flex items-center gap-1"
                                                            initial={false}
                                                            animate={{ opacity: processed ? 1 : 0 }}
                                                            transition={{ duration: 0.25, delay: processed ? 0.25 + i * 0.08 : 0 }}
                                                        >
                                                            <span className="h-2.5 w-2.5 rounded-sm border border-ink" style={{ backgroundColor: c.top }} />
                                                            {c.name}
                                                        </motion.span>
                                                    ))}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="relative h-8">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                                key={act}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.3 }}
                                className="whitespace-nowrap rounded-sm border border-ink/20 bg-white px-3 py-1.5 text-xs font-medium text-ink"
                            >
                                {act === 1
                                    ? 'Upload any image and reduce it to four print colors'
                                    : 'Preview the 3D Crocs charm, then export STL or 3MF'}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JibbitzPreview;
