import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthSplitLayout from '../components/AuthSplitLayout';

const PYTHON_API_BASE = import.meta.env.VITE_PYTHON_API_BASE || "http://127.0.0.1:8000";

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const redirectTo = location.state?.from?.pathname || '/';

  const [username, setUsername] = useState(
    () => localStorage.getItem('remembered_username') || ''
  );
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(
    () => Boolean(localStorage.getItem('remembered_username'))
  );

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setErrorMessage('Please enter both your username and password.');
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch(`${PYTHON_API_BASE}/api/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: cleanUsername,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.message || 'Invalid credentials. Please try again.');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('username', data.username);

      if (rememberMe) {
        localStorage.setItem('remembered_username', data.username);
      } else {
        localStorage.removeItem('remembered_username');
      }

      setSuccessMessage(`Welcome back, ${data.username}! Redirecting...`);
      setTimeout(() => {
        navigate(redirectTo, { replace: true });
      }, 800);
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        'Authentication failed. Please check your credentials.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="login"
      title="Welcome Back"
      subtitle="Sign in with your citizen credentials to continue to your AI opportunity dashboard."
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
          <label htmlFor="username" className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Username <span className="text-red-500">*</span>
          </label>
          <input
            id="username"
            name="username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your registered username"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-purple-700 focus:ring-2 focus:ring-purple-600/20 transition"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Password <span className="text-red-500">*</span>
            </label>
            <Link to="/forgot-password" className="text-xs text-purple-700 font-semibold hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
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

        <div className="pt-0.5">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              name="rememberMe"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-purple-700 cursor-pointer"
            />
            <span className="text-xs text-slate-600">
              Remember my username on this device
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="auth-purple-submit"
        >
          {isSubmitting ? 'Verifying Credentials...' : 'Continue to Dashboard →'}
        </button>

        <p className="text-center text-xs text-slate-500 pt-2">
          New to Edu-Nexis Navigator?{' '}
          <Link to="/register" className="text-purple-700 font-bold hover:underline">
            Create an Account
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}