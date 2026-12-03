import { Outlet, useLocation } from "react-router-dom";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { useEffect } from "react";
import { useFocus } from "../store/focus";
import { useTasks } from "../store/tasks";
import { useSessionStore } from "../auth/session";

export function AppShell() {
  const user = useSessionStore((s) => s.user);
  const tickResync = useFocus((s) => s.tickResync);
  const fetchTasks = useTasks((s) => s.fetch);
  const clearTasks = useTasks((s) => s.clear);
  const location = useLocation();

  useEffect(() => {
    tickResync();
  }, [tickResync]);

  useEffect(() => {
    if (!user) {
      clearTasks();
      return;
    }
    void fetchTasks();
  }, [user, fetchTasks, clearTasks]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header />
      <main key={location.pathname} className="flex-1 w-full animate-page-in">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
