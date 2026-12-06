import { useState } from 'react';
import { Link } from 'react-router-dom';

const PYTHON_API_BASE = 'http://127.0.0.1:8000';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid registered email address.');
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch(`${PYTHON_API_BASE}/api/v1/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.message || 'Unable to send password reset email.');
      }

      setEmailSent(true);
      setSuccessMessage(
        data.message || 'Password reset token sent to your email. Please check your inbox.'
      );
    } catch (err) {
      setErrorMessage(
        err?.message || 'Failed to process password reset request. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-slate-800 flex flex-col justify-between selection:bg-teal-700 selection:text-white">
      {/* Official Jurisdiction Top Masthead Ribbon */}
      <aside aria-label="Official government portal notice" className="bg-[#EFEEEA] border-b border-slate-200/80 py-1.5 px-4 sm:px-6 lg:px-12 text-slate-600 text-xs">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span className="font-medium tracking-wide">
              An Official National Education Portal • Citizen Account Recovery
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1 cursor-default">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Standard 256-Bit SSL
            </span>
          </div>
        </div>
      </aside>

      {/* Main Navigation Bar */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center p-1.5 shadow-xs">
              <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
                <circle cx="50" cy="50" r="46" stroke="#0F172A" strokeWidth="2.5" fill="#F8FAFC" />
                <circle cx="50" cy="50" r="41" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
                <path d="M50 20 L78 33 L50 46 L22 33 Z" fill="#0F172A" />
                <path d="M30 40 V56 C30 65 50 74 50 74 C50 74 70 65 70 56 V40" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <path d="M50 46 V74" stroke="#0D9488" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="50" cy="33" r="3.2" fill="#0D9488" />
                <path d="M38 52 C44 56 56 56 62 52" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold text-slate-900 tracking-tight leading-tight">
                Edu-Nexis Navigator
              </span>
              <span className="text-xs text-slate-500 font-medium tracking-wide">
                Department of National Education Services
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <Link
              to="/login"
              className="text-slate-900 font-semibold hover:text-teal-700 underline underline-offset-4 transition-colors"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
        <div className="w-full max-w-lg">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm p-8 sm:p-10 transition-all">
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200/70 text-teal-800 text-xs font-semibold tracking-wide mb-3">
                <svg className="w-3.5 h-3.5 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                Credential Recovery Gateway
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Forgot Password
              </h1>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                Enter the email address registered with your Edu-Nexis account. We will send you a time-limited reset token.
              </p>
            </div>

            {errorMessage && (
              <div role="alert" className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2.5">
                <svg className="w-5 h-5 text-red-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div role="status" className="mb-6 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm space-y-3">
                <div className="flex items-start gap-2.5">
                  <svg className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{successMessage}</span>
                </div>
                <Link
                  to="/reset-password"
                  className="inline-flex items-center justify-center w-full h-10 bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs rounded-lg transition-colors"
                >
                  Proceed to Enter Reset Token &rarr;
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="email" className="text-sm font-semibold text-slate-800">
                    Registered Email Address <span className="text-red-500">*</span>
                  </label>
                  <span className="text-xs text-slate-400">Token valid for 2 mins</span>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.gov or personal email"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-slate-300 bg-white text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 transition"
                  />
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-semibold text-sm rounded-lg shadow-xs hover:shadow-sm transition-all duration-150 flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Dispatching Reset Token...</span>
                    </>
                  ) : (
                    <>
                      <span>{emailSent ? 'Resend Reset Token' : 'Send Reset Token'}</span>
                      <svg className="w-4 h-4 text-slate-300 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </>
                  )}
                </button>
              </div>

              <div className="text-center pt-2 space-y-2">
                <p className="text-xs text-slate-500">
                  Already have a reset token?{' '}
                  <Link
                    to="/reset-password"
                    className="text-teal-700 font-semibold hover:text-teal-800 hover:underline"
                  >
                    Reset Password Now
                  </Link>
                </p>
                <p className="text-xs text-slate-500">
                  Remembered your password?{' '}
                  <Link
                    to="/login"
                    className="text-slate-800 font-semibold hover:text-teal-700 hover:underline"
                  >
                    Sign In
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* Official Agency Footer */}
      <footer className="bg-[#F5F4F0] border-t border-slate-200/80 py-8 px-4 sm:px-6 lg:px-12 text-slate-500 text-xs mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
            <span className="font-semibold text-slate-800">Edu-Nexis Navigator</span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span>
              © {new Date().getFullYear()} Department of National Education Services. All rights reserved.
            </span>
          </div>
          <nav aria-label="Footer legal and support links" className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2">
            <a href="#privacy" className="hover:text-slate-800 hover:underline transition-colors">Privacy Policy</a>
            <a href="#security" className="hover:text-slate-800 hover:underline transition-colors">Security Compliance</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
