import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Pause, Play } from 'lucide-react';
import { ExperienceScene } from '../three/ExperienceScene';

interface ExperiencePageProps {
  onGoEducation: () => void;
  onGoHome: () => void;
  onGoSkills: () => void;
}

const EXPERIENCE_ITEMS = [
  {
    index: '01',
    title: 'Web Development Intern — Solvimate Pvt. Ltd.',
    headingColor: 'text-[#14532d]',
    meta: 'Solvimate Pvt. Ltd. · Feb 2026 – June 2026',
    description:
      'Working as a Web Development Intern building responsive user interfaces, integrating RESTful APIs, and contributing to scalable full-stack web features using modern JavaScript, React, and backend technologies. Focused on clean code quality, smooth user experiences, and timely feature delivery.',
  },
  {
    index: '02',
    title: 'Web Development Virtual Intern — Oasis InfoByte',
    headingColor: 'text-[#115e59]',
    meta: 'Oasis InfoByte · Virtual Internship',
    description:
      'Completed a hands-on virtual internship focused on full-stack web development, designing and building a complete Pizza Delivery web application with interactive menu browsing, order customization, cart management, and responsive frontend workflows.',
  },
];

export function ExperiencePage({ onGoEducation, onGoHome, onGoSkills }: ExperiencePageProps) {
  const [paused, setPaused] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [visibleSteps, setVisibleSteps] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleSteps(3);
      return;
    }

    const timers = [120, 380, 660].map((delay, i) =>
      window.setTimeout(() => setVisibleSteps(i + 1), delay)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const reveal = (step: number) => `reveal-line ${visibleSteps >= step ? 'is-visible' : ''}`;

  return (
    <>
      {/* Isolated Full-Viewport 3D Formal Boy Scene (framed on right side on desktop) */}
      <ExperienceScene paused={paused} />

      {/* Strong Left-Side Readability Wash (desktop) + soft top-down fade (mobile) */}
      <div
        aria-hidden="true"
        className="wash-left hidden md:block pointer-events-none fixed inset-y-0 left-0 w-[60%] z-[1]"
      />
      <div
        aria-hidden="true"
        className="wash-mobile-top md:hidden pointer-events-none fixed inset-x-0 top-0 h-[62%] z-[1]"
      />

      {/* Left-Side Experience Content — guaranteed clearance below fixed navbar */}
      <main className="pointer-events-none fixed inset-0 z-10 overflow-y-auto px-6 md:px-14 lg:px-20 pt-24 pb-28">
        <div className="min-h-full flex items-start md:items-center justify-start">
          <div className="pointer-events-auto w-full max-w-[570px] select-text">
            {/* Two-color heading matching portfolio motif */}
            <h1
              className={`${reveal(1)} font-display font-bold tracking-[-0.03em] leading-[1.08] mb-6`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              <span className="text-[#14532d]">Work</span>{' '}
              <span className="text-[#0f766e]">Experience</span>
            </h1>

            {/* Clean unboxed entries separated by crisp hairline dividers */}
            <div className="divide-y divide-[#b8cfc0]">
              {EXPERIENCE_ITEMS.map((item, idx) => (
                <article
                  key={item.title}
                  className={`${reveal(idx + 2)} ${idx === 0 ? 'pb-6' : 'py-6'}`}
                >
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className="font-mono-code text-xs font-semibold tabular-nums text-[#2b4234]">
                      {item.index}.
                    </span>
                    <h2
                      className={`font-display text-[18px] md:text-[21px] font-bold tracking-[-0.015em] ${item.headingColor}`}
                    >
                      {item.title}
                    </h2>
                  </div>
                  <p className="text-xs font-semibold text-[#233b2d] mb-2 pl-7">
                    {item.meta}
                  </p>
                  <p className="font-body text-[14.5px] md:text-[15.5px] font-medium leading-[1.64] text-[#112017] pl-7 max-w-[54ch]">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Collapsible Bottom Dock — desktop only */}
      <div
        className={`hidden md:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex-col items-center transition-transform duration-300 ease-out ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
        }`}
      >
        <button
          type="button"
          onClick={() => setDockOpen((prev) => !prev)}
          aria-expanded={dockOpen}
          className="inline-flex items-center gap-1.5 px-3 py-1 mb-1.5 text-[11px] font-medium text-[#354a3d] hover:text-[#111f16] bg-[rgba(255,255,255,0.92)] border border-[#d1e2d5] rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              Hide Controls
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              Show Controls
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 bg-[rgba(255,255,255,0.94)] border border-[#d1e2d5] rounded-xl shadow-[0_8px_28px_rgba(17,31,22,0.08)]">
          <button
            type="button"
            onClick={onGoEducation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Education
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Home
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {paused ? (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Play
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                Pause
              </>
            )}
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onGoSkills}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skills &rarr;
          </button>
        </div>
      </div>
    </>
  );
}
