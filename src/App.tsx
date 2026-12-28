/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  FastForward,
  FileText,
  Home,
  LampDesk,
  Moon,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from './lib/theme';
import { type CameraPreset, HeroScene } from './three/HeroScene';
import { EducationPage } from './components/EducationPage';
import { ExperiencePage } from './components/ExperiencePage';
import { SkillsPage } from './components/SkillsPage';
import { ProjectsPage } from './components/ProjectsPage';
import { GithubPage } from './components/GithubPage';
import { ContactPage } from './components/ContactPage';

const SOCIAL_LINKS = [
  {
    name: 'GitHub',
    href: 'https://github.com/abiraisingh',
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/abirai-singh-330832297',
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
        <path d="M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    ),
  },
  {
    name: 'Gmail',
    href: 'mailto:singhabirai75@gmail.com',
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
        <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
      </svg>
    ),
  },
  {
    name: 'WhatsApp',
    href: 'https://wa.me/918825019012',
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zm5.81 14.13c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.91-1.26-4.8-4.19-4.95-4.38-.14-.19-1.18-1.57-1.18-3 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
      </svg>
    ),
  },
];


const ROLE_TAGS = [
  'Full Stack Developer',
  'MERN Stack Developer',
  'Software Developer',
];

const DESCRIPTION_LINES = [
  'I am passionate about building web applications using',
  'modern web technologies like React, Node.js, Express.js,',
  'JavaScript and MongoDB. I love converting ideas into',
  'code and interactive websites.',
];

// Total lines: 1 ("Hii, I'm") + 2 ("Abirai Singh") + 3 (role tags) + 4..7 (description lines) + 8 (actions) + 9 (socials)
const TOTAL_REVEAL_STEPS = 9;

const PAGE_ORDER = [
  'home',
  'education',
  'experience',
  'skills',
  'projects',
  'github',
  'contact',
] as const;

type PageId = (typeof PAGE_ORDER)[number];

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [replayToken, setReplayToken] = useState(0);
  const [skipToken, setSkipToken] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [lampBoost, setLampBoost] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [visibleLines, setVisibleLines] = useState(0);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();

  const revealTimersRef = useRef<number[]>([]);

  const clearRevealTimers = useCallback(() => {
    revealTimersRef.current.forEach((id) => window.clearTimeout(id));
    revealTimersRef.current = [];
  }, []);

  const triggerLineByLineReveal = useCallback(
    (instant = false) => {
      clearRevealTimers();
      if (instant) {
        setVisibleLines(TOTAL_REVEAL_STEPS);
        return;
      }

      // Line-by-line cadence beginning the instant the boy sits on the chair
      const delays = [60, 420, 860, 1280, 1600, 1920, 2240, 2580, 2860];
      delays.forEach((delay, idx) => {
        const id = window.setTimeout(() => {
          setVisibleLines((prev) => Math.max(prev, idx + 1));
        }, delay);
        revealTimersRef.current.push(id);
      });
    },
    [clearRevealTimers]
  );

  const handleSeated = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    triggerLineByLineReveal(prefersReduced);
  }, [triggerLineByLineReveal]);

  const handleReplay = useCallback(() => {
    clearRevealTimers();
    setVisibleLines(0);
    setCameraPreset('hero');
    setReplayToken((n) => n + 1);
  }, [clearRevealTimers]);

  const handleSkip = useCallback(() => {
    clearRevealTimers();
    setSkipToken((n) => n + 1);
    setVisibleLines(TOTAL_REVEAL_STEPS);
  }, [clearRevealTimers]);

  // Keyboard shortcuts: H toggles bottom dock, R replays intro, Escape closes resume modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setResumeOpen(false);
      } else if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        handleReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      clearRevealTimers();
    };
  }, [clearRevealTimers, handleReplay]);

  const navigate = useCallback(
    (page: 'home' | 'education' | 'experience' | 'skills' | 'projects' | 'github' | 'contact') => {
      setResumeOpen(false);
      setCurrentPage(page);
      if (page === 'home') setCameraPreset('hero');
    },
    []
  );

  const goHome = useCallback(() => navigate('home'), [navigate]);

  const lineClass = (step: number) =>
    `reveal-line ${visibleLines >= step ? 'is-visible' : ''}`;

  return (
    <div className="relative w-full h-screen overflow-hidden select-none bg-[#f8fbf8] text-[#111f16]">
      {/* Top Navigation Bar — Clean 3-zone contract with soft top wash */}
      <header
        className="wash-header fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-8 px-6 md:px-12 py-4 pointer-events-none"
      >
        <button
          type="button"
          onClick={() => {
            if (currentPage === 'home') handleReplay();
            else goHome();
          }}
          className="pointer-events-auto font-display text-lg font-bold tracking-tight text-[#111f16] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#166534] rounded"
        >
          Abirai Singh
        </button>

        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto hidden md:flex items-center gap-5 lg:gap-7 text-sm font-semibold text-[#1e3326]"
        >
          <button
            type="button"
            onClick={goHome}
            className={`nav-link-underline whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#09140d] ${
              currentPage === 'home' ? 'is-active text-[#09140d]' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => navigate('education')}
            className={`nav-link-underline whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#09140d] ${
              currentPage === 'education' ? 'is-active text-[#09140d]' : ''
            }`}
          >
            Education
          </button>
          <button
            type="button"
            onClick={() => navigate('experience')}
            className={`nav-link-underline whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#09140d] ${
              currentPage === 'experience' ? 'is-active text-[#09140d]' : ''
            }`}
          >
            Experience
          </button>
          <button
            type="button"
            onClick={() => navigate('skills')}
            className={`nav-link-underline whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#09140d] ${
              currentPage === 'skills' ? 'is-active text-[#09140d]' : ''
            }`}
          >
            Skills
          </button>
          <button
            type="button"
            onClick={() => navigate('projects')}
            className={`nav-link-underline whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#09140d] ${
              currentPage === 'projects' ? 'is-active text-[#09140d]' : ''
            }`}
          >
            Projects
          </button>
          <button
            type="button"
            onClick={() => navigate('github')}
            className={`nav-link-underline whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#09140d] ${
              currentPage === 'github' ? 'is-active text-[#09140d]' : ''
            }`}
          >
            GitHub
          </button>
        </nav>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#d1e2d5] bg-white text-[#1e3326] hover:bg-[#edf5ef] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#fde68a]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#166534]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('contact')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
          >
            Let&apos;s Talk
          </button>
        </div>
      </header>

      {currentPage === 'education' ? (
        <EducationPage
          onBackHome={goHome}
          onGoExperience={() => navigate('experience')}
        />
      ) : currentPage === 'experience' ? (
        <ExperiencePage
          onGoEducation={() => navigate('education')}
          onGoHome={goHome}
          onGoSkills={() => navigate('skills')}
        />
      ) : currentPage === 'skills' ? (
        <SkillsPage
          onGoExperience={() => navigate('experience')}
          onGoHome={goHome}
          onGoProjects={() => navigate('projects')}
        />
      ) : currentPage === 'projects' ? (
        <ProjectsPage
          onGoSkills={() => navigate('skills')}
          onGoHome={goHome}
          onGoGithub={() => navigate('github')}
        />
      ) : currentPage === 'github' ? (
        <GithubPage
          onGoProjects={() => navigate('projects')}
          onGoHome={goHome}
          onGoContact={() => navigate('contact')}
        />
      ) : currentPage === 'contact' ? (
        <ContactPage
          onGoGithub={() => navigate('github')}
          onGoHome={goHome}
        />
      ) : (
        <>
          {/* Isolated Full-Viewport 3D WebGL Canvas */}
          <HeroScene
            replayToken={replayToken}
            skipToken={skipToken}
            cameraPreset={cameraPreset}
            lampBoost={lampBoost}
            onSeated={handleSeated}
          />

          {/* Strong Left-Side Readability Wash (desktop) + soft top-down fade (mobile) */}
          <div
            aria-hidden="true"
            className="wash-left hidden md:block pointer-events-none fixed inset-y-0 left-0 w-[60%] z-[1]"
          />
          <div
            aria-hidden="true"
            className="wash-mobile-top md:hidden pointer-events-none fixed inset-x-0 top-0 h-[62%] z-[1]"
          />

      {/* Left-Side Semantic Hero Introduction (Reveals line by line when boy sits on chair) */}
      <main
        className="pointer-events-none fixed inset-0 z-10 overflow-y-auto px-6 md:px-14 lg:px-20 pt-24 pb-28"
        aria-live="polite"
      >
        <div className="min-h-full flex items-start md:items-center">
        <div className="max-w-[560px] select-text">
          {/* Line 1: "Hii, I'm" */}
          <p
            className={`${lineClass(1)} font-body text-lg md:text-xl font-semibold tracking-tight text-[#14532d] mb-1.5`}
          >
            Hii, I&apos;m
          </p>

          {/* Line 2: "Abirai Singh" */}
          <h1
            className={`${lineClass(2)} font-display font-bold tracking-[-0.03em] leading-[1.05] text-[#09140d] mb-4`}
            style={{
              fontSize: 'clamp(2.5rem, 5vw, 4.1rem)',
              textWrap: 'balance',
            }}
          >
            Abirai Singh
          </h1>

          {/* Line 3: Unboxed clean role tags separated by | */}
          <div
            className={`${lineClass(3)} flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm md:text-[15px] font-semibold text-[#163020] mb-6`}
          >
            {ROLE_TAGS.map((tag, idx) => (
              <span key={tag} className="inline-flex items-center gap-2.5">
                <span>{tag}</span>
                {idx < ROLE_TAGS.length - 1 && (
                  <span aria-hidden="true" className="text-[#4e785c] font-semibold">
                    |
                  </span>
                )}
              </span>
            ))}
          </div>

          {/* Lines 4–7: Description revealed smoothly line by line */}
          <p className="font-body text-[15.5px] md:text-[17px] font-medium leading-[1.68] text-[#15261c] max-w-[50ch] mb-8">
            {DESCRIPTION_LINES.map((text, idx) => (
              <span
                key={text}
                className={`${lineClass(4 + idx)} block`}
              >
                {text}
              </span>
            ))}
          </p>

          {/* Line 8: View Projects + Resume buttons */}
          <div className={`${lineClass(8)} pointer-events-auto flex flex-wrap items-center gap-3 mb-5`}>
            <button
              type="button"
              onClick={() => navigate('projects')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
            >
              View Projects
            </button>
            <button
              type="button"
              onClick={() => setResumeOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#166534] bg-white hover:bg-[#ecf5ef] border border-[#b9d4c1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              Resume
            </button>
          </div>

          {/* Line 9: Social Links (GitHub, LinkedIn, Gmail, WhatsApp) */}
          <nav
            aria-label="Social links"
            className={`${lineClass(9)} pointer-events-auto flex flex-wrap items-center gap-5`}
          >
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.name}
                href={item.href}
                target={item.name === 'Gmail' ? undefined : '_blank'}
                rel={item.name === 'Gmail' ? undefined : 'noopener noreferrer'}
                aria-label={item.name}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#182e21] hover:text-[#14532d] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#166534] rounded"
              >
                {item.icon}
                <span>{item.name}</span>
              </a>
            ))}
          </nav>
        </div>
        </div>
      </main>

      {/* Embedded PDF Resume Modal */}
      {resumeOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[rgba(17,31,22,0.42)]"
          onClick={() => setResumeOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Abirai Singh Resume PDF"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[820px] h-[88vh] flex flex-col rounded-xl border border-[#cde0d2] bg-white overflow-hidden shadow-[0_24px_60px_rgba(17,31,22,0.22)]"
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#e3eee6] shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[#111f16] truncate">
                  Abirai Singh — Resume
                </h2>
                <p className="text-xs font-medium text-[#354a3d] truncate">
                  singhabirai75@gmail.com · +91 8825019012 · Bengaluru, India
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="/assets/aistudio/Abirai_Singh_Resume_73c5be6a.pdf"
                  download="Abirai_Singh_Resume.pdf"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download PDF
                </a>
                <a
                  href="/assets/aistudio/Abirai_Singh_Resume_73c5be6a.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#166534] bg-white border border-[#b9d4c1] hover:bg-[#ecf5ef] rounded-lg transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  Open
                </a>
                <button
                  type="button"
                  onClick={() => setResumeOpen(false)}
                  aria-label="Close resume"
                  className="p-1.5 text-[#566d5e] hover:text-[#111f16] rounded-lg hover:bg-[#edf5ef] cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-[#f3f7f4] overflow-hidden">
              <iframe
                src="/assets/aistudio/Abirai_Singh_Resume_73c5be6a.pdf#toolbar=0"
                title="Abirai Singh Resume"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

          {/* Collapsible Bottom Control Dock — desktop only (mobile uses Prev/Home/Next bottom bar) */}
          <div
            className={`hidden md:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex-col items-center transition-transform duration-300 ease-out ${
              dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
            }`}
          >
            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              aria-expanded={dockOpen}
              className="inline-flex items-center gap-1.5 px-3 py-1 mb-1.5 text-[11px] font-medium text-[#354a3d] hover:text-[#111f16] bg-[rgba(255,255,255,0.9)] border border-[#d1e2d5] rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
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

            <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 bg-[rgba(255,255,255,0.92)] border border-[#d1e2d5] rounded-xl shadow-[0_8px_28px_rgba(17,31,22,0.08)] max-w-[94vw] overflow-x-auto">
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Replay
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                Skip
              </button>

              <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

              <div
                role="group"
                aria-label="Camera angle"
                className="flex items-center gap-0.5 p-0.5 bg-[#edf5ef] rounded-lg shrink-0"
              >
                {(
                  [
                    ['hero', 'Hero'],
                    ['desk', 'Desk'],
                    ['side', 'Side'],
                  ] as const
                ).map(([preset, label]) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCameraPreset(preset)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      cameraPreset === preset
                        ? 'bg-white text-[#166534] shadow-[0_1px_3px_rgba(17,31,22,0.1)]'
                        : 'text-[#445c4c] hover:text-[#111f16]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

              <button
                type="button"
                onClick={() => setLampBoost((prev) => !prev)}
                aria-pressed={lampBoost}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lampBoost
                    ? 'bg-[#e6f2ea] text-[#166534]'
                    : 'text-[#445c4c] hover:bg-[#edf5ef]'
                }`}
              >
                <LampDesk className="w-3.5 h-3.5" aria-hidden="true" />
                {lampBoost ? 'Lamp Warm' : 'Lamp Soft'}
              </button>

              <span aria-hidden="true" className="h-4 w-px bg-[#d6e4da] mx-0.5 shrink-0" />

              <button
                type="button"
                onClick={() => navigate('education')}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Education &rarr;
              </button>
            </div>
          </div>
        </>
      )}

      {/* Mobile-only Bottom Navigation Bar: Prev Page, Home, Next Page */}
      {!resumeOpen && (() => {
        const pageIndex = PAGE_ORDER.indexOf(currentPage);
        const prevPage = pageIndex > 0 ? PAGE_ORDER[pageIndex - 1] : null;
        const nextPage = pageIndex < PAGE_ORDER.length - 1 ? PAGE_ORDER[pageIndex + 1] : null;
        return (
          <nav
            aria-label="Mobile page navigation"
            className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 p-1.5 bg-[rgba(255,255,255,0.96)] border border-[#d1e2d5] rounded-2xl shadow-[0_10px_28px_rgba(17,31,22,0.12)]"
          >
            <button
              type="button"
              disabled={!prevPage}
              onClick={() => prevPage && navigate(prevPage)}
              className={`inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                prevPage
                  ? 'text-[#1e3527] hover:bg-[#e6f1e9] cursor-pointer'
                  : 'text-[#7c9484] opacity-45 cursor-not-allowed'
              }`}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              Prev
            </button>

            <button
              type="button"
              onClick={goHome}
              aria-current={currentPage === 'home' ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'home'
                  ? 'bg-[#166534] text-white'
                  : 'text-[#166534] bg-[#edf5ef] hover:bg-[#e6f1e9]'
              }`}
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              Home
            </button>

            <button
              type="button"
              disabled={!nextPage}
              onClick={() => nextPage && navigate(nextPage)}
              className={`inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                nextPage
                  ? 'text-[#1e3527] hover:bg-[#e6f1e9] cursor-pointer'
                  : 'text-[#7c9484] opacity-45 cursor-not-allowed'
              }`}
            >
              Next
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </nav>
        );
      })()}
    </div>
  );
}
