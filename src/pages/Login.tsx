import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { signInWithGoogle, useSessionStore } from "../auth/session";

export default function Login() {
  const { session, loading } = useSessionStore();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!loading && session) return <Navigate to="/today" replace />;

  const onGoogle = async () => {
    try {
      setBusy(true);
      setError(null);
      await signInWithGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed");
      setBusy(false);
    }
  };

  const hhmmss = now.toLocaleTimeString("en-GB", { hour12: false });

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col animate-page-in">
      <header className="border-b border-outline-variant px-6 md:px-10 h-14 flex items-center justify-between">
        <div className="flex items-baseline gap-1 select-none">
          <span className="font-serif italic text-xl leading-none">D</span>
          <span className="font-sans font-semibold text-sm tracking-[0.12em]">ayflow</span>
        </div>
        <span className="font-mono text-xs text-on-surface-variant tabular-nums">{hhmmss}</span>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 md:px-10 py-12">
        <div className="w-full max-w-md flex flex-col gap-6">
          <div>
            <h1 className="font-serif text-5xl md:text-6xl leading-[1] text-on-surface mb-4">
              Track your <span className="italic">day</span>.
            </h1>
            <p className="font-sans text-on-surface-variant">
              A quiet place to plan tasks, focus, and see where your time actually went.
              Sign in with Google and start.
            </p>
          </div>

          <button
            type="button"
            onClick={onGoogle}
            disabled={busy}
            className="animate-fade-up flex items-center justify-center gap-3 bg-on-surface text-surface border border-on-surface px-5 py-3 font-sans font-semibold text-sm hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 disabled:cursor-wait"
          >
            <svg className="w-5 h-5" viewBox="0 0 48 48" aria-hidden>
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.5 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.7 6 29.1 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.7 6 29.1 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5 0 9.6-1.9 13.1-5l-6-5c-1.9 1.3-4.3 2.1-7.1 2.1-5.3 0-9.7-3.5-11.3-8.3l-6.5 5C9.5 39.5 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.5l6 5C40.3 35.9 44 30.5 44 24c0-1.2-.1-2.4-.4-3.5z" />
            </svg>
            <span>{busy ? "Redirecting…" : "Continue with Google"}</span>
          </button>

          {error && (
            <div className="border border-error bg-error-container text-on-error-container px-3 py-2 font-sans text-sm">
              {error}
            </div>
          )}

          <p className="font-sans text-xs text-on-surface-variant">
            Your data is private. Everything is scoped to your account via row-level security.
          </p>
        </div>
      </main>

      <footer className="border-t border-outline-variant px-6 md:px-10 h-10 flex items-center justify-between font-sans text-xs text-on-surface-variant">
        <span>Dayflow</span>
        <span>Signal over noise.</span>
      </footer>
    </div>
  );
}
