import React, { useEffect, useState } from 'react';
import { Lock, LogIn, UserPlus, X } from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';

export function LoginModal() {
  const open = useWorkSphereStore((s) => s.authModalOpen);
  const message = useWorkSphereStore((s) => s.authGateMessage);
  const authUsers = useWorkSphereStore((s) => s.authUsers);
  const closeLoginModal = useWorkSphereStore((s) => s.closeLoginModal);
  const signInAccount = useWorkSphereStore((s) => s.signInAccount);
  const registerAccount = useWorkSphereStore((s) => s.registerAccount);

  const [mode, setMode] = useState<'signin' | 'signup'>(
    authUsers.length === 0 ? 'signup' : 'signin'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPassword('');
    setMode(authUsers.length === 0 ? 'signup' : 'signin');

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLoginModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, authUsers.length, closeLoginModal]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const res = await registerAccount({ name, email, password });
        if (!res.ok) setError(res.error ?? 'Could not create account.');
      } else {
        const res = await signInAccount(email, password);
        if (!res.ok) setError(res.error ?? 'Invalid email or password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1333]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to WorkSphere"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeLoginModal();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] shadow-2xl">
        {/* Vibrant Header Strip */}
        <div className="ws-gradient-accent px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                <Lock className="h-4 w-4 text-white" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold leading-tight">
                  {mode === 'signin' ? 'Sign in to WorkSphere' : 'Create Your Account'}
                </h2>
                <p className="mt-0.5 text-xs text-white/90">{message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeLoginModal}
              aria-label="Close login modal"
              className="rounded-lg p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Segmented Mode Switch */}
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[var(--ws-surface-soft)] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-[var(--ws-surface)] text-[#7C3AED] shadow-sm'
                  : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-[var(--ws-surface)] text-[#EC4899] shadow-sm'
                  : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#F43F5E]/40 bg-[#FCE7F3] px-3.5 py-2.5 text-xs font-medium text-[#BE123C]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  autoComplete="name"
                  className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                autoComplete="email"
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={mode === 'signup' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl ws-gradient-accent py-2.5 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {submitting
                ? 'Verifying...'
                : mode === 'signin'
                  ? 'Sign In & Enter'
                  : 'Create Account & Enter'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-[var(--ws-text-secondary)]">
            Your credentials are salted and hashed locally inside your browser&apos;s IndexedDB.
          </p>
        </div>
      </div>
    </div>
  );
}
