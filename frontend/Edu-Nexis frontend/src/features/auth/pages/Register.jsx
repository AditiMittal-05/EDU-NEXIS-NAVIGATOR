import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthSplitLayout from '../components/AuthSplitLayout';

const PYTHON_API_BASE = import.meta.env.VITE_PYTHON_API_BASE || "http://127.0.0.1:8000";

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    agreeTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const passwordCriteria = [
    { label: '8+ chars', valid: formData.password.length >= 8 },
    { label: 'Upper & lower', valid: /[a-z]/.test(formData.password) && /[A-Z]/.test(formData.password) },
    { label: '1+ number', valid: /\d/.test(formData.password) },
  ];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!formData.username.trim() || !formData.email.trim() || !formData.password) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    if (!formData.agreeTerms) {
      setErrorMessage('Please accept the Data Governance and Privacy Terms to continue.');
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await fetch(`${PYTHON_API_BASE}/api/v1/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: formData.username.trim(),
          email: formData.email.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.message || "Registration failed.");
      }

      localStorage.setItem("username", data.username);

      if (data.token) {
        localStorage.setItem("token", data.token);
        setSuccessMessage(`${data.message} Redirecting to dashboard...`);
        setTimeout(() => {
          navigate("/", { replace: true });
        }, 800);
      } else {
        setSuccessMessage(`${data.message} Redirecting to sign in...`);
        setTimeout(() => {
          navigate("/login", { replace: true });
        }, 1000);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        'Failed to complete registration. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="register"
      title="Create Account"
      subtitle="Register once to unlock AI-matched jobs, competitive exams, scholarships, and skill roadmaps."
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
            value={formData.username}
            onChange={handleChange}
            placeholder="e.g. aditi.mittal"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-purple-700 focus:ring-2 focus:ring-purple-600/20 transition"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={formData.email}
            onChange={handleChange}
            placeholder="name@example.com"
            className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-purple-700 focus:ring-2 focus:ring-purple-600/20 transition"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              value={formData.password}
              onChange={handleChange}
              placeholder="Min. 8 characters"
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

          {formData.password.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs">
              {passwordCriteria.map((c, idx) => (
                <div
                  key={idx}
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

        <label className="flex items-start gap-2.5 cursor-pointer select-none pt-0.5">
          <input
            type="checkbox"
            name="agreeTerms"
            checked={formData.agreeTerms}
            onChange={handleChange}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-purple-700 cursor-pointer"
          />
          <span className="text-xs text-slate-600 leading-relaxed">
            I agree to the{' '}
            <a href="#terms" className="text-purple-700 underline font-semibold">
              Educational Data Governance &amp; Privacy Terms
            </a>.
          </span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="auth-purple-submit"
        >
          {isSubmitting ? 'Creating Account...' : 'Create Account →'}
        </button>

        <p className="text-center text-xs text-slate-500 pt-2">
          Already have an account?{' '}
          <Link to="/login" className="text-purple-700 font-bold hover:underline">
            Sign In
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}