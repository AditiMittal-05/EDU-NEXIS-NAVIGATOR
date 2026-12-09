import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthSplitLayout from '../components/AuthSplitLayout';

const PYTHON_API_BASE = import.meta.env.VITE_PYTHON_API_BASE || 'http://127.0.0.1:8000';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [token, setToken] = useState(() => searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const passwordCriteria = [
    { label: '6+ chars', valid: newPassword.length >= 6 },
    { label: 'Upper & lower', valid: /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword) },
    { label: 'Passwords match', valid: newPassword.length > 0 && newPassword === confirmPassword },
  ];

  const handleOtpChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
    setToken(digitsOnly);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanOtp = token.trim();
    if (cleanOtp.length !== 6) {
      setErrorMessage('Please enter the 6-digit OTP sent to your email.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter carefully.');
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch(`${PYTHON_API_BASE}/api/v1/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: cleanOtp,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.message || 'Unable to reset password.');
      }

      setSuccessMessage(`${data.message || 'Password has been reset successfully.'} Redirecting to Sign In...`);
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1500);
    } catch (err) {
      setErrorMessage(
        err?.message || 'Failed to reset password. Your OTP may have expired.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="login"
      title="Reset Password"
      subtitle="Enter the 6-digit verification OTP sent to your email and set a new password."
    >
      {errorMessage && (
        <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div role="status" className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="token" className="text-xs font-bold uppercase tracking-wider text-slate-700">
              6-Digit Verification OTP <span className="text-red-500">*</span>
            </label>
            <Link to="/forgot-password" className="text-xs text-purple-700 font-semibold hover:underline">
              Resend OTP?
            </Link>
          </div>
          <input
            id="token"
            name="token"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={token}
            onChange={handleOtpChange}
            placeholder="• • • • • •"
            className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-purple-50/40 text-slate-900 placeholder-slate-400 text-xl font-bold font-mono tracking-[0.55em] text-center focus:outline-none focus:border-purple-700 focus:ring-2 focus:ring-purple-600/20 transition"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="newPassword" className="text-xs font-bold uppercase tracking-wider text-slate-700">
            New Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              id="newPassword"
              name="newPassword"
              type={showPassword ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min. 6 characters"
              className="w-full h-11 pl-3.5 pr-16 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-purple-700 focus:ring-2 focus:ring-purple-600/20 transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-semibold text-purple-700 hover:text-purple-900"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Confirm New Password <span className="text-red-500">*</span>
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-purple-700 focus:ring-2 focus:ring-purple-600/20 transition"
          />

          {(newPassword.length > 0 || confirmPassword.length > 0) && (
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs">
              {passwordCriteria.map((c) => (
                <div
                  key={c.label}
                  className={`px-2 py-1 rounded-md text-center font-semibold ${
                    c.valid ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-slate-50 text-slate-400'
                  }`}
                >
                  {c.valid ? '✓ ' : ''}{c.label}
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="auth-purple-submit"
        >
          {isSubmitting ? 'Verifying OTP & Updating...' : 'Verify OTP & Update Password →'}
        </button>

        <p className="text-center text-xs text-slate-500 pt-2">
          Remembered your password?{' '}
          <Link to="/login" className="text-purple-700 font-bold hover:underline">
            Back to Sign In
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}