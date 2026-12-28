import { type ReactNode, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Binary,
  Boxes,
  ChevronDown,
  ChevronUp,
  Cloud,
  Code2,
  Coffee,
  Component,
  Container,
  Database,
  Flame,
  GitBranch,
  HardDrive,
  Image,
  Layers,
  LayoutGrid,
  Leaf,
  Network,
  Palette,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Table2,
  Terminal,
  Wind,
  Zap,
} from 'lucide-react';
import { SHELF_SKILLS, SKILLS, type SkillItem } from '../data/skills';
import { SkillsScene } from '../three/SkillsScene';

interface SkillsPageProps {
  onGoExperience: () => void;
  onGoHome: () => void;
  onGoProjects: () => void;
}

function SkillIcon({ id, color }: { id: string; color: string }): ReactNode {
  switch (id) {
    case 'react':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke={color} strokeWidth="1.75" aria-hidden="true">
          <circle cx="12" cy="12" r="2.2" fill={color} stroke="none" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
        </svg>
      );
    case 'typescript':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill={color} />
          <text
            x="16.8"
            y="17.8"
            textAnchor="end"
            fontFamily="sans-serif"
            fontSize="10"
            fontWeight="800"
            fill="#ffffff"
          >
            TS
          </text>
        </svg>
      );
    case 'javascript':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill={color} />
          <text
            x="16.8"
            y="17.8"
            textAnchor="end"
            fontFamily="sans-serif"
            fontSize="10.2"
            fontWeight="800"
            fill="#1a1a1a"
          >
            JS
          </text>
        </svg>
      );
    case 'nextjs':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill={color} />
          <path d="M8.5 16V8l8.8 11.4" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M15.5 8v4.8" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'nodejs':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke={color} strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2.4l8.3 4.8v9.6L12 21.6l-8.3-4.8V7.2L12 2.4z" />
          <path d="M9.5 14.5v-5l5 5v-5" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'express':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3.5" fill={color} />
          <text
            x="12"
            y="16"
            textAnchor="middle"
            fontFamily="sans-serif"
            fontSize="10.5"
            fontWeight="700"
            fill="#f8fafc"
          >
            ex
          </text>
        </svg>
      );
    case 'postgresql':
      return <Database className="w-5 h-5" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'mongodb':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M12 2.4c3.4 3.4 5.4 6.9 5.4 10.6 0 3.7-2.2 6.6-4.7 8.1l-.7 1-.7-1c-2.5-1.5-4.7-4.4-4.7-8.1 0-3.7 2-7.2 5.4-10.6z"
            fill={color}
          />
          <path d="M12 5.5v14.8" stroke="#e6fffb" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'prisma':
      return <Layers className="w-5 h-5" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'tailwind':
      return <Wind className="w-5 h-5" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'html5':
      return <Code2 className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'css3':
      return <Palette className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'sql':
      return <Table2 className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'java':
      return <Coffee className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'python':
      return <Terminal className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'redux':
      return <Boxes className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'tanstack':
      return <RefreshCw className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'framer':
      return <Sparkles className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'radix':
      return <LayoutGrid className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'spring':
      return <Leaf className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'fastapi':
      return <Zap className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'websockets':
      return <Radio className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'redis':
      return <Flame className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'git':
      return <GitBranch className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'docker':
      return <Container className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'cloudflare':
      return <Cloud className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'postman':
      return <Send className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'cloudinary':
      return <Image className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'dsa':
      return <Binary className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'oop':
      return <Component className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'dbms':
      return <HardDrive className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
    case 'sysdesign':
    default:
      return <Network className="w-4 h-4" style={{ color }} strokeWidth={2} aria-hidden="true" />;
  }
}

export function SkillsPage({ onGoExperience, onGoHome, onGoProjects }: SkillsPageProps) {
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [hoveredSkillId, setHoveredSkillId] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(0);

  const activeSkillId = hoveredSkillId ?? selectedSkillId;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisibleSteps(4);
      return;
    }

    const timers = [100, 260, 420, 580].map((delay, i) =>
      window.setTimeout(() => setVisibleSteps(i + 1), delay)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const reveal = (step: number) => `reveal-line ${visibleSteps >= step ? 'is-visible' : ''}`;

  const handleCardClick = (skill: SkillItem) => {
    setSelectedSkillId((prev) => (prev === skill.id ? null : skill.id));
  };

  return (
    <>
      {/* Isolated Full-Viewport 3D Table & Tech Books Scene (framed on left side on desktop) */}
      <SkillsScene
        activeSkillId={activeSkillId}
        onSelectSkill={(id) => setSelectedSkillId((prev) => (prev === id ? null : id))}
        resetToken={resetToken}
      />

      {/* Strong Right-Side Readability Wash (desktop) + soft top-down fade (mobile) */}
      <div
        aria-hidden="true"
        className="wash-right hidden md:block pointer-events-none fixed inset-y-0 right-0 w-[62%] z-[1]"
      />
      <div
        aria-hidden="true"
        className="wash-mobile-top md:hidden pointer-events-none fixed inset-x-0 top-0 h-[66%] z-[1]"
      />

      {/* Right-Side Skills Cards Grid — guaranteed clearance below fixed navbar */}
      <main className="pointer-events-none fixed inset-0 z-10 overflow-y-auto px-5 md:px-10 lg:px-16 pt-22 pb-28">
        <div className="min-h-full flex items-start md:items-center justify-end">
          <div className="pointer-events-auto w-full max-w-[600px] select-text">
            <h1
              className={`${reveal(1)} font-display font-bold tracking-[-0.03em] leading-[1.06] mb-1.5`}
              style={{ fontSize: 'clamp(1.95rem, 3.4vw, 2.95rem)' }}
            >
              <span className="text-[#14532d]">Technical</span>{' '}
              <span className="text-[#0f766e]">Skills</span>
            </h1>

            <p className={`${reveal(2)} font-body text-[13.5px] md:text-[14px] font-medium text-[#2b4234] mb-4`}>
              Hover or click any skill card or book on the table or shelf to highlight it.
            </p>

            {/* Core Table Skills (10 cards) */}
            <div className={`${reveal(3)} grid grid-cols-2 gap-2`}>
              {SKILLS.map((skill) => {
                const isActive = activeSkillId === skill.id;
                const isSelected = selectedSkillId === skill.id;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredSkillId(skill.id)}
                    onMouseLeave={() => setHoveredSkillId((prev) => (prev === skill.id ? null : prev))}
                    onFocus={() => setHoveredSkillId(skill.id)}
                    onBlur={() => setHoveredSkillId((prev) => (prev === skill.id ? null : prev))}
                    onClick={() => handleCardClick(skill)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] ${
                      isActive
                        ? 'border-[#14532d] bg-[#f1f8f3] shadow-[0_8px_20px_rgba(20,83,45,0.12)] -translate-y-0.5'
                        : 'border-[#d1e2d5] bg-white hover:border-[#7ca789]'
                    }`}
                  >
                    <span
                      className="skill-icon-badge w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${skill.bookColor}18` }}
                    >
                      <SkillIcon id={skill.id} color={skill.bookColor} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-[13.5px] font-bold leading-tight text-[#112017] truncate">
                        {skill.name}
                      </span>
                      <span className="block text-[11px] font-medium leading-tight text-[#2c4436] mt-0.5 truncate">
                        {skill.category}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bookshelf Skills — all "Also worked with" technologies in card format */}
            <div className={`${reveal(4)} mt-4 pt-3 border-t border-[#d1e2d5]`}>
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.08em] text-[#14532d] mb-2">
                Also worked with · Bookshelf
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {SHELF_SKILLS.map((skill) => {
                  const isActive = activeSkillId === skill.id;
                  const isSelected = selectedSkillId === skill.id;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      aria-pressed={isSelected}
                      onMouseEnter={() => setHoveredSkillId(skill.id)}
                      onMouseLeave={() => setHoveredSkillId((prev) => (prev === skill.id ? null : prev))}
                      onFocus={() => setHoveredSkillId(skill.id)}
                      onBlur={() => setHoveredSkillId((prev) => (prev === skill.id ? null : prev))}
                      onClick={() => handleCardClick(skill)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] ${
                        isActive
                          ? 'border-[#14532d] bg-[#f1f8f3] shadow-[0_6px_16px_rgba(20,83,45,0.12)] -translate-y-0.5'
                          : 'border-[#d6e5d9] bg-[rgba(255,255,255,0.96)] hover:border-[#7ca789]'
                      }`}
                    >
                      <span
                        className="skill-icon-badge w-6.5 h-6.5 rounded-md flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${skill.bookColor}18` }}
                      >
                        <SkillIcon id={skill.id} color={skill.bookColor} />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-[12px] font-bold leading-tight text-[#112017] truncate">
                          {skill.name}
                        </span>
                        <span className="block text-[10px] font-medium leading-tight text-[#355040] truncate">
                          {skill.category}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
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
            onClick={onGoExperience}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Experience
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
            onClick={() => setResetToken((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset View
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onGoProjects}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Projects &rarr;
          </button>
        </div>
      </div>
    </>
  );
}
