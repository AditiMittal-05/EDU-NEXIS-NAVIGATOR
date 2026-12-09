import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthSplitLayout from '../components/AuthSplitLayout';

const PYTHON_API_BASE = import.meta.env.VITE_PYTHON_API_BASE || 'http://127.0.0.1:8000';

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
    <AuthSplitLayout
      mode="login"
      title="Forgot Password"
      subtitle="Enter your registered email address and we will dispatch a time-limited reset token."
    >
      {errorMessage && (
        <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div role="status" className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm space-y-2.5">
          <p>{successMessage}</p>
          <Link
            to="/reset-password"
            className="inline-flex items-center justify-center w-full h-9 bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs rounded-lg transition-colors"
          >
            Proceed to Enter Reset Token &rarr;
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Registered Email <span className="text-red-500">*</span>
            </label>
            <span className="text-xs text-slate-400">Token valid for 2 mins</span>
          </div>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-purple-700 focus:ring-2 focus:ring-purple-600/20 transition"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="auth-purple-submit"
        >
          {isSubmitting ? 'Dispatching Reset Token...' : emailSent ? 'Resend Reset Token →' : 'Send Reset Token →'}
        </button>

        <div className="text-center pt-2 space-y-1.5 text-xs text-slate-500">
          <p>
            Already have a reset token?{' '}
            <Link to="/reset-password" className="text-purple-700 font-bold hover:underline">
              Reset Password Now
            </Link>
          </p>
          <p>
            Remembered your password?{' '}
            <Link to="/login" className="text-slate-800 font-semibold hover:text-purple-700 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </form>
    </AuthSplitLayout>
  );
}