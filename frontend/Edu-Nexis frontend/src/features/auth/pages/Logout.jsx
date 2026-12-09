import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hook/useAuth';
import AuthSplitLayout from '../components/AuthSplitLayout';

const PYTHON_API_BASE = import.meta.env.VITE_PYTHON_API_BASE || "http://127.0.0.1:8000";

export default function Logout() {
  const { handleLogout, setUser } = useAuth() || {};
  const navigate = useNavigate();
  const hasCalledLogout = useRef(false);

  const [signedOutUser] = useState(
    () => localStorage.getItem('username') || 'Citizen'
  );
  const [statusMessage, setStatusMessage] = useState('Revoking session token...');

  useEffect(() => {
    if (hasCalledLogout.current) return;
    hasCalledLogout.current = true;

    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username') || '';

    (async () => {
      try {
        if (token) {
          const res = await fetch(`${PYTHON_API_BASE}/api/v1/auth/logout`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'X-Username': username,
              'Content-Type': 'application/json',
            },
          });

          if (res.ok) {
            const data = await res.json();
            setStatusMessage(data.message || 'Logged out successfully');
          } else {
            setStatusMessage('Session closed locally.');
          }
        } else {
          setStatusMessage('No active token found. Session closed.');
        }
      } catch {
        setStatusMessage('Logged out locally.');
      } finally {
        localStorage.removeItem('token');
        localStorage.removeItem('username');

        if (typeof handleLogout === 'function') {
          handleLogout();
        } else if (typeof setUser === 'function') {
          setUser(null);
        }
      }
    })();
  }, [handleLogout, setUser]);

  return (
    <AuthSplitLayout
      mode="login"
      title="You Are Signed Out"
      subtitle={`Thank you, ${signedOutUser}. Your Edu-Nexis session has been securely terminated.`}
    >
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-purple-50 border border-purple-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-700 text-white flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-purple-800">
              Session Status
            </div>
            <div className="text-sm font-medium text-slate-700">
              {statusMessage}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/login')}
          className="auth-purple-submit"
        >
          Sign In Again →
        </button>

        <button
          type="button"
          onClick={() => navigate('/register')}
          className="w-full h-11 bg-white hover:bg-purple-50 text-purple-800 font-semibold text-sm rounded-xl border border-purple-200 transition-all cursor-pointer"
        >
          Create Another Account
        </button>

        <p className="text-center text-xs text-slate-400 pt-2">
          For shared devices, close all browser tabs to ensure complete session isolation.
        </p>
      </div>
    </AuthSplitLayout>
  );
}