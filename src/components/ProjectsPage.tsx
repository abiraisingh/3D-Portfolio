import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { PROJECTS } from '../data/projects';
import { ProjectsScene } from '../three/ProjectsScene';

interface ProjectsPageProps {
  onGoSkills: () => void;
  onGoHome: () => void;
  onGoGithub: () => void;
}

export function ProjectsPage({ onGoSkills, onGoHome, onGoGithub }: ProjectsPageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dockOpen, setDockOpen] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [liveNotice, setLiveNotice] = useState(false);

  const total = PROJECTS.length;
  const project = PROJECTS[activeIndex];

  const handlePrev = useCallback(() => {
    setLiveNotice(false);
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const handleNext = useCallback(() => {
    setLiveNotice(false);
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleSteps(3);
      return;
    }

    const timers = [100, 260, 440].map((delay, i) =>
      window.setTimeout(() => setVisibleSteps(i + 1), delay)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  // Arrow keys flip book pages cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePrev, handleNext]);

  const reveal = (step: number) => `reveal-line ${visibleSteps >= step ? 'is-visible' : ''}`;

  return (
    <>
      {/* Isolated Full-Viewport 3D Open Hardcover Book Scene (right side on desktop) */}
      <ProjectsScene
        activeIndex={activeIndex}
        onPrev={handlePrev}
        onNext={handleNext}
        resetToken={resetToken}
      />

      {/* Strong Left-Side Readability Wash (desktop) + soft top-down fade (mobile) */}
      <div
        aria-hidden="true"
        className="wash-left hidden md:block pointer-events-none fixed inset-y-0 left-0 w-[52%] z-[1]"
      />
      <div
        aria-hidden="true"
        className="wash-mobile-top md:hidden pointer-events-none fixed inset-x-0 top-0 h-[66%] z-[1]"
      />

      {/* Left-Side Single Project Showcase — guaranteed clearance below fixed navbar */}
      <main
        className="pointer-events-none fixed inset-0 z-10 overflow-y-auto px-6 md:px-14 lg:px-20 pt-24 pb-32"
        aria-live="polite"
      >
        <div className="min-h-full flex items-start md:items-center justify-start">
          <div className="pointer-events-auto w-full max-w-[500px] select-text">
            <h1
              className={`${reveal(1)} font-display font-bold tracking-[-0.03em] leading-[1.08] mb-2`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              <span className="text-[#14532d]">Selected</span>{' '}
              <span className="text-[#9a3412]">Projects</span>
            </h1>

            <p className={`${reveal(2)} font-mono-code text-xs font-semibold tabular-nums text-[#2b4234] mb-6`}>
              Project {project.index} of 0{total} &middot; Flip pages with arrows or click the book
            </p>

            {/* Single Active Project Display (transitions smoothly when switching) */}
            <article key={project.id} className={`${reveal(3)} border-t border-b border-[#bfd3c5] py-6`}>
              <p
                className={`font-body text-xs font-bold uppercase tracking-[0.06em] mb-2 ${project.headingColor}`}
              >
                {project.subtitle}
              </p>

              <h2
                className={`font-display text-[26px] md:text-[32px] font-bold tracking-[-0.025em] leading-[1.12] mb-4 ${project.headingColor}`}
              >
                {project.title}
              </h2>

              <p className="font-body text-[15px] md:text-[16.5px] font-medium leading-[1.68] text-[#112017] max-w-[46ch] mb-5">
                {project.description}
              </p>

              <p className="font-mono-code text-[12.5px] font-semibold text-[#284032] mb-6">
                {project.tech}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
                >
                  View on GitHub
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>

                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#166534] bg-white hover:bg-[#ecf5ef] border border-[#b9d4c1] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
                  >
                    Live Link
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (project.liveAction === 'home') onGoHome();
                      else setLiveNotice(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#166534] bg-white hover:bg-[#ecf5ef] border border-[#b9d4c1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
                  >
                    Live Link
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {liveNotice && !project.liveUrl && project.liveAction !== 'home' && (
                <p className="font-body text-xs font-medium text-[#2b4234] mt-3">
                  Live deployment URL not added yet — share the link and I&apos;ll connect it here.
                </p>
              )}

              {/* Mobile-only inline project switcher (since bottom dock is page nav on mobile) */}
              <div className="md:hidden flex items-center justify-between gap-2 mt-5 pt-4 border-t border-[#d1e2d5]">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous project"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532d] bg-[#edf6f0] hover:bg-[#dceddf] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Prev Project
                </button>
                <span className="font-mono-code text-xs font-semibold tabular-nums text-[#2b4234]">
                  {project.index} / 0{total}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next project"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Next Project
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </main>

      {/* Collapsible Bottom Control Dock — desktop only */}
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

        <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 bg-[rgba(255,255,255,0.95)] border border-[#d1e2d5] rounded-xl shadow-[0_8px_28px_rgba(17,31,22,0.08)] max-w-[95vw] overflow-x-auto">
          <button
            type="button"
            onClick={onGoSkills}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Skills
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Home
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous project"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532d] bg-[#edf6f0] hover:bg-[#dceddf] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Prev
          </button>

          <span className="font-mono-code text-xs font-semibold tabular-nums text-[#2b4234] px-1 whitespace-nowrap shrink-0">
            {project.index} / 0{total}
          </span>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next project"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Next
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => setResetToken((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onGoGithub}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            GitHub &rarr;
          </button>
        </div>
      </div>
    </>
  );
}
