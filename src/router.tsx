import { createBrowserRouter, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AppShell } from "./components/AppShell";
import { PageFallback } from "./components/PageFallback";
import { RequireAuth } from "./auth/RequireAuth";

const Login = lazy(() => import("./pages/Login"));
const Today = lazy(() => import("./pages/Today"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Timeline = lazy(() => import("./pages/Timeline"));
const Calendar = lazy(() => import("./pages/Calendar"));
const History = lazy(() => import("./pages/History"));

const wrap = (Node: React.ComponentType) => (
  <Suspense fallback={<PageFallback />}>
    <Node />
  </Suspense>
);

export const router = createBrowserRouter([
  { path: "/login", element: wrap(Login) },
  {
    path: "/",
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: "today", element: wrap(Today) },
      { path: "dashboard", element: wrap(Dashboard) },
      { path: "timeline", element: wrap(Timeline) },
      { path: "calendar", element: wrap(Calendar) },
      { path: "history", element: wrap(History) },
      { path: "*", element: <Navigate to="/today" replace /> },
    ],
  },
]);
