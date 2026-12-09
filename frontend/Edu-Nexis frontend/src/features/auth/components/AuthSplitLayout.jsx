import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './AuthSplitLayout.css';

const ROTATING_WORDS = [
  'Selection.',
  'Placement.',
  'Global Admission.',
  'Govt. Service.',
  'Excellence.'
];

export default function AuthSplitLayout({ mode = 'login', title, subtitle, children }) {
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="auth-split-shell">
      {/* LEFT SECTION: Vibrant Purple Hero with Live Animated Text */}
      <section className="auth-left-hero">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />

        {/* Top Brand Identity */}
        <div className="auth-left-brand">
          <div className="auth-left-badge-icon">EN</div>
          <div>
            <span className="auth-left-brand-name">EDU-NEXIS</span>
            <span className="auth-left-brand-sub">AI Career &amp; Opportunity Navigator</span>
          </div>
        </div>

        {/* Center Animated Emblem */}
        <div className="auth-center-showcase">
          <div className="auth-emblem-ring">
            <svg width="86" height="86" viewBox="0 0 100 100" fill="none">
              {/* Target Shield & Arrow Emblem */}
              <path
                d="M22 26 L50 38 L78 26 V54 C78 70 50 82 50 82 C50 82 22 70 22 54 Z"
                fill="rgba(255,255,255,0.95)"
              />
              <circle cx="50" cy="53" r="14" stroke="#4C1D95" strokeWidth="5.5" fill="none" />
              <circle cx="50" cy="53" r="4.5" fill="#FBBF24" />
              <path
                d="M50 53 L84 22 M84 22 L72 22 M84 22 L84 34"
                stroke="#FBBF24"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h2 className="auth-center-title">
            EDU-NEXIS <span>NAVIGATOR</span>
          </h2>

          <div className="auth-live-pill">
            <span className="auth-live-dot" />
            <span>AI Multi-Agent Discovery • 7 Opportunity Streams</span>
          </div>
        </div>

        {/* Bottom Animated Tagline */}
        <div className="auth-bottom-copy">
          <h1 className="auth-animated-heading">
            From Preparation to{' '}
            <span key={wordIndex} className="auth-highlight-word">
              {ROTATING_WORDS[wordIndex]}
            </span>
            <span className="auth-cursor-blink" />
          </h1>
          <p className="auth-bottom-desc">
            Real-time eligibility matching across Government Jobs, Competitive Exams, Private Tech
            Roles, Higher Education, and Scholarships — your next breakthrough starts here.
          </p>
        </div>
      </section>

      {/* RIGHT SECTION: Crisp White Background with Form */}
      <section className="auth-right-panel">
        <div className="auth-right-inner">
          <div className="auth-right-mini-brand">
            <div className="auth-right-mini-logo">EN</div>
            <span>Edu-Nexis Navigator</span>
          </div>

          <h2 className="auth-right-heading">{title}</h2>
          <p className="auth-right-sub">{subtitle}</p>

          {/* Purple Pill Mode Switcher */}
          <div className="auth-mode-tabs">
            <Link
              to="/login"
              className={`auth-mode-tab ${mode === 'login' ? 'active' : ''}`}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className={`auth-mode-tab ${mode === 'register' ? 'active' : ''}`}
            >
              Create Account
            </Link>
          </div>

          {children}
        </div>
      </section>
    </div>
  );
}