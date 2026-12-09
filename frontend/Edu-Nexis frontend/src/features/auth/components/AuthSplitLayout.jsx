import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import EduNexisLogo from '../../layout/EduNexisLogo';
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
          <EduNexisLogo size={44} />
          <div>
            <span className="auth-left-brand-name">EDU-NEXIS</span>
            <span className="auth-left-brand-sub">AI Career &amp; Opportunity Navigator</span>
          </div>
        </div>

        {/* Center Animated Emblem */}
        <div className="auth-center-showcase">
          <div className="auth-emblem-ring">
            <EduNexisLogo size={112} />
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
            <EduNexisLogo showShadow={false} size={36} />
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