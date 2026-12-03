import { memo, useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "../lib/cn";
import { currentSessionMs, useFocus } from "../store/focus";
import { useSessionStore } from "../auth/session";
import { avatar } from "../lib/images";
import { pad2 } from "../lib/time";

const NAV = [
  { to: "/today", label: "Today" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/timeline", label: "Timeline" },
  { to: "/calendar", label: "Calendar" },
  { to: "/history", label: "History" },
];

export const Header = memo(function Header() {
  const focus = useFocus();
  const { user, signOut } = useSessionStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [, tick] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  // Tick every second only when the timer is running (keeps header digits live).
  useEffect(() => {
    if (!focus.isRunning) return;
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [focus.isRunning]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ??
    (user?.user_metadata?.name as string | undefined) ??
    user?.email ??
    "You";

  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ??
    (user?.user_metadata?.picture as string | undefined) ??
    avatar(user?.email ?? "you");

  const sessionSec = Math.floor(currentSessionMs(focus) / 1000);
  const sessionLabel = `${pad2(Math.floor(sessionSec / 60))}:${pad2(sessionSec % 60)}`;

  return (
    <header className="sticky top-0 z-50 w-full bg-surface/90 backdrop-blur-md border-b border-outline-variant">
      <div className="h-14 px-6 md:px-10 flex items-center justify-between gap-6">
        <div className="flex items-baseline gap-1 select-none shrink-0">
          <span className="font-serif italic text-xl leading-none text-on-surface">D</span>
          <span className="font-sans font-semibold text-sm tracking-[0.12em] text-on-surface">ayflow</span>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "px-3 py-1.5 font-sans text-sm font-medium transition-colors",
                  isActive
                    ? "text-on-surface bg-surface-container-high"
                    : "text-on-surface-variant hover:text-on-surface",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => (focus.isRunning ? focus.pause() : focus.start())}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 font-sans text-sm font-medium border transition-all",
              focus.isRunning
                ? "border-on-surface bg-on-surface text-surface"
                : "border-outline-variant text-on-surface hover:border-on-surface hover:bg-surface-container-high",
            )}
          >
            <span className={cn("w-1.5 h-1.5 rounded-full",
              focus.isRunning ? "bg-primary-container animate-pulse-soft" : "bg-outline")} />
            {focus.isRunning ? <span className="tabular-nums font-mono">{sessionLabel}</span> : <span>Focus</span>}
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Profile menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              <img alt={displayName} className="w-8 h-8 object-cover border border-outline-variant" src={avatarUrl} />
            </button>
            {menuOpen && (
              <div className="animate-fade-up absolute right-0 top-full mt-2 w-60 border border-on-surface bg-surface-container-lowest z-50">
                <div className="p-3 border-b border-outline-variant">
                  <div className="font-sans text-xs text-on-surface-variant">Signed in</div>
                  <div className="font-sans font-semibold text-sm text-on-surface truncate">{displayName}</div>
                  <div className="font-mono text-xs text-on-surface-variant truncate mt-0.5">{user?.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); void signOut(); }}
                  className="w-full text-left px-3 py-2.5 font-sans text-sm font-medium text-on-surface hover:bg-surface-container-high"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
});
