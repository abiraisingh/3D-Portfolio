import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';
import { EducationScene } from '../three/EducationScene';

interface EducationPageProps {
  onBackHome: () => void;
  onGoExperience: () => void;
}

const EDUCATION_ITEMS = [
  {
    index: '01',
    title: 'B.E. Computer Science & Engineering',
    headingColor: 'text-[#14532d]',
    meta: 'MVJ College of Engineering, Bengaluru · 8.34 / 10 CGPA',
    description:
      'Completed my Bachelor of Engineering in Computer Science at MVJ College of Engineering, Bengaluru, earning an 8.34 CGPA out of 10 with a strong foundation in software engineering and computer science fundamentals.',
  },
  {
    index: '02',
    title: 'Courses in Full Stack Development',
    headingColor: 'text-[#115e59]',
    meta: 'Udemy & Self-Learning · MERN Stack & AI Integrations',
    description:
      'Completed focused courses in the MERN stack and modern web development through Udemy and self-learning on YouTube, building multiple hands-on projects while actively exploring practical AI integrations.',
  },
  {
    index: '03',
    title: 'High Schooling (10+2)',
    headingColor: 'text-[#92400e]',
    meta: 'Billawar Public School, Jammu & Kashmir · JKBOSE',
    description:
      'Pursued my 10+2 higher secondary education in Physics, Chemistry, Mathematics, English, and Physical Education at Billawar Public School, Billawar, Jammu & Kashmir under JKBOSE.',
  },
];

export function EducationPage({ onBackHome, onGoExperience }: EducationPageProps) {
  const [paused, setPaused] = useState(false);
  const [replayToken, setReplayToken] = useState(0);
  const [dockOpen, setDockOpen] = useState(true);
  const [visibleSteps, setVisibleSteps] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleSteps(4);
      return;
    }

    const timers = [120, 380, 660, 940].map((delay, i) =>
      window.setTimeout(() => setVisibleSteps(i + 1), delay)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const reveal = (step: number) => `reveal-line ${visibleSteps >= step ? 'is-visible' : ''}`;

  return (
    <>
      {/* Isolated Full-Viewport 3D School Road Scene (framed on left side on desktop) */}
      <EducationScene paused={paused} replayToken={replayToken} />

      {/* Strong Right-Side Readability Wash (desktop) + soft top-down fade (mobile) */}
      <div
        aria-hidden="true"
        className="wash-right hidden md:block pointer-events-none fixed inset-y-0 right-0 w-[62%] z-[1]"
      />
      <div
        aria-hidden="true"
        className="wash-mobile-top md:hidden pointer-events-none fixed inset-x-0 top-0 h-[66%] z-[1]"
      />

      {/* Right-Side Education Journey Content — guaranteed clearance below fixed navbar */}
      <main className="pointer-events-none fixed inset-0 z-10 overflow-y-auto px-6 md:px-14 lg:px-20 pt-24 pb-28">
        <div className="min-h-full flex items-start md:items-center justify-end">
          <div className="pointer-events-auto w-full max-w-[580px] select-text">
            {/* Page Heading — Both words in distinct high-contrast colors */}
            <h1
              className={`${reveal(1)} font-display font-bold tracking-[-0.03em] leading-[1.08] mb-5`}
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.15rem)' }}
            >
              <span className="text-[#14532d]">Education</span>{' '}
              <span className="text-[#9a3412]">Journey</span>
            </h1>

            {/* Clean unboxed milestones separated by crisp hairline dividers */}
            <div className="divide-y divide-[#b8cfc0]">
              {EDUCATION_ITEMS.map((item, idx) => (
                <article
                  key={item.title}
                  className={`${reveal(idx + 2)} ${idx === 0 ? 'pb-4' : 'py-4'}`}
                >
                  <div className="flex items-baseline gap-3 mb-0.5">
                    <span className="font-mono-code text-xs font-semibold tabular-nums text-[#2b4234]">
                      {item.index}.
                    </span>
                    <h2
                      className={`font-display text-[17.5px] md:text-[20px] font-bold tracking-[-0.015em] ${item.headingColor}`}
                    >
                      {item.title}
                    </h2>
                  </div>
                  <p className="text-xs font-semibold text-[#233b2d] mb-1.5 pl-7">
                    {item.meta}
                  </p>
                  <p className="font-body text-[14.5px] md:text-[15px] font-medium leading-[1.6] text-[#112017] pl-7 max-w-[54ch]">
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
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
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
                Play Walk
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                Pause
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setPaused(false);
              setReplayToken((n) => n + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restart Walk
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onGoExperience}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#14532d] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Experience &rarr;
          </button>
        </div>
      </div>
    </>
  );
}
