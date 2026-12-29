import { FormEvent, useEffect, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Mail,
  RotateCcw,
  Send,
} from 'lucide-react';
import { ContactScene } from '../three/ContactScene';

interface ContactPageProps {
  onGoGithub: () => void;
  onGoHome: () => void;
}

const CONTACT_EMAIL = 'singhabirai75@gmail.com';
const EMAILJS_PUBLIC_KEY = 'ge4KtQP5Aolqg-Lsp';

emailjs.init({
  publicKey: EMAILJS_PUBLIC_KEY,
  blockHeadless: true,
  limitRate: {
    id: 'portfolio-contact-form',
    throttle: 60_000,
  },
});

const DIRECT_LINKS = [
  { name: 'GitHub', href: 'https://github.com/abiraisingh' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/abirai-singh-330832297' },
];

export function ContactPage({ onGoGithub, onGoHome }: ContactPageProps) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const [sendToken, setSendToken] = useState(0);
  const [resetToken, setResetToken] = useState(0);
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

    const timers = [100, 240, 380, 520].map((delay, i) =>
      window.setTimeout(() => setVisibleSteps(i + 1), delay)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const reveal = (step: number) => `reveal-line ${visibleSteps >= step ? 'is-visible' : ''}`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const honeypot = formRef.current?.elements.namedItem('company_website');
    if (honeypot instanceof HTMLInputElement && honeypot.value.trim()) {
      return;
    }
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill out your name, email, and message.');
      return;
    }
    if (!formRef.current) return;

    setError(null);
    setSending(true);
    try {
      await emailjs.sendForm(
        'service_8g9iqff',
        'template_qdr8u4d',
        formRef.current
      );
      setSubmitted(true);
      setSendToken((n) => n + 1);
    } catch {
      setError(
        'Could not send via EmailJS right now. You can retry or use Open Email App below.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API blocked; user can still select email text
    }
  };

  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    `Portfolio Inquiry from ${name.trim() || 'Visitor'}`
  )}&body=${encodeURIComponent(
    `${message.trim()}\n\n— ${name.trim()} (${email.trim()})`
  )}`;

  return (
    <>
      {/* Isolated Full-Viewport 3D Envelope & Paper Airplane Scene (right side on desktop) */}
      <ContactScene sendToken={sendToken} resetToken={resetToken} />

      {/* Strong Left-Side Readability Wash (desktop) + soft top-down fade (mobile) */}
      <div
        aria-hidden="true"
        className="wash-left hidden md:block pointer-events-none fixed inset-y-0 left-0 w-[56%] z-[1]"
      />
      <div
        aria-hidden="true"
        className="wash-mobile-top md:hidden pointer-events-none fixed inset-x-0 top-0 h-[68%] z-[1]"
      />

      {/* Left-Side Contact Form & Direct Links — safe clearance below fixed navbar */}
      <main className="pointer-events-none fixed inset-0 z-10 overflow-y-auto px-6 md:px-14 lg:px-20 pt-24 pb-28">
        <div className="min-h-full flex items-start md:items-center justify-start">
          <div className="pointer-events-auto w-full max-w-[490px] select-text">
            <h1
              className={`${reveal(1)} font-display font-bold tracking-[-0.03em] leading-[1.08] mb-2`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              <span className="text-[#14532d]">Get in</span>{' '}
              <span className="text-[#0f766e]">Touch</span>
            </h1>

            <p className={`${reveal(2)} font-body text-[14.5px] md:text-[15.5px] font-medium leading-[1.6] text-[#1f3327] mb-6`}>
              Open to full-stack engineering roles, freelance web projects, and software collaborations.
            </p>

            {/* Live EmailJS Contact Form */}
            {!submitted ? (
              <form
                ref={formRef}
                onSubmit={(e) => void handleSubmit(e)}
                className={`${reveal(3)} space-y-3.5`}
                noValidate
              >
                <div
                  aria-hidden="true"
                  className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden"
                >
                  <label htmlFor="company-website">Leave this field empty</label>
                  <input
                    id="company-website"
                    type="text"
                    name="company_website"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-xs font-semibold text-[#1e3527] mb-1">
                      Your Name
                    </span>
                    <input
                      type="text"
                      name="from_name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Sharma"
                      required
                      disabled={sending}
                      className="w-full px-3.5 py-2.5 text-sm font-medium text-[#112017] bg-white border border-[#c3d8c9] rounded-lg focus:outline-2 focus:outline-[#166534] placeholder:text-[#7c9484] disabled:opacity-60"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-semibold text-[#1e3527] mb-1">
                      Email Address
                    </span>
                    <input
                      type="email"
                      name="from_email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      disabled={sending}
                      className="w-full px-3.5 py-2.5 text-sm font-medium text-[#112017] bg-white border border-[#c3d8c9] rounded-lg focus:outline-2 focus:outline-[#166534] placeholder:text-[#7c9484] disabled:opacity-60"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="block text-xs font-semibold text-[#1e3527] mb-1">
                    Message
                  </span>
                  <textarea
                    rows={4}
                    name="message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell me about your project or opportunity..."
                    required
                    disabled={sending}
                    className="w-full px-3.5 py-2.5 text-sm font-medium text-[#112017] bg-white border border-[#c3d8c9] rounded-lg focus:outline-2 focus:outline-[#166534] placeholder:text-[#7c9484] resize-none disabled:opacity-60"
                  />
                </label>

                {error && (
                  <p role="alert" className="text-xs font-semibold text-[#9a3412]">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532d] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
                  >
                    {sending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        Sending…
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" aria-hidden="true" />
                        Send Message
                      </>
                    )}
                  </button>

                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#166534] bg-white hover:bg-[#ecf5ef] border border-[#b9d4c1] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    Open Email App
                  </a>
                </div>
              </form>
            ) : (
              <div className={`${reveal(3)} rounded-xl border border-[#b9d4c1] bg-[#f1f8f3] p-5`}>
                <h2 className="font-display text-lg font-bold text-[#14532d] mb-1.5">
                  Message sent successfully!
                </h2>
                <p className="font-body text-sm font-medium text-[#1e3527] leading-relaxed mb-4">
                  Thanks for reaching out, {name.trim()}! Your message has been delivered to{' '}
                  <strong>{CONTACT_EMAIL}</strong>. I&apos;ll reply soon.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="px-4 py-2 text-sm font-semibold text-[#166534] bg-white hover:bg-[#ecf5ef] border border-[#b9d4c1] rounded-lg transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            )}

            {/* Direct Email, LinkedIn, and GitHub links */}
            <div className={`${reveal(4)} mt-6 pt-5 border-t border-[#cde0d2]`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-mono-code text-sm font-semibold text-[#14532d] hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#1e3527] bg-white border border-[#c3d8c9] hover:bg-[#edf6f0] rounded-md transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#14532d]" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy Email
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-[#182e21]">
                {DIRECT_LINKS.map((link) => (
                  <a
                    key={link.name}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#14532d] hover:underline transition-colors"
                  >
                    {link.name}
                  </a>
                ))}
              </div>
            </div>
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

        <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 bg-[rgba(255,255,255,0.95)] border border-[#d1e2d5] rounded-xl shadow-[0_8px_28px_rgba(17,31,22,0.08)]">
          <button
            type="button"
            onClick={onGoGithub}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            GitHub
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#1e3527] hover:bg-[#e6f1e9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
        </div>
      </div>
    </>
  );
}
