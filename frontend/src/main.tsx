import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { supabase } from "./lib/supabase/client";
import "./index.css";
import { useAuthStore } from "./stores/authStore";
import { sessionManager } from "./utils/sessionManager";

// Never block first paint on auth for longer than this. If the session
// check is slow, render the app anyway; useAuth keeps its own loading state.
const BOOT_TIMEOUT_MS = 6000;

// After a redeploy, an open tab still references the old hashed chunks.
// Vite fires this event when a lazy import fails; reload once to pick up
// the new build (the session flag prevents a reload loop).
window.addEventListener("vite:preloadError", (event) => {
  if (sessionStorage.getItem("tb-chunk-reload")) return;
  sessionStorage.setItem("tb-chunk-reload", "1");
  event.preventDefault();
  window.location.reload();
});
window.addEventListener("load", () => {
  window.setTimeout(() => sessionStorage.removeItem("tb-chunk-reload"), 10000);
});

function Bootloader() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const timer = window.setTimeout(() => {
      console.warn("[boot] session check timed out, rendering anyway");
      if (isMounted) setReady(true);
    }, BOOT_TIMEOUT_MS);

    (async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          sessionManager.clearAllAuthData();
          useAuthStore.getState().clearAuth();
        }
      } catch (error) {
        console.error("[boot] session check failed:", error);
      } finally {
        window.clearTimeout(timer);
        if (isMounted) setReady(true);
      }
    })();
    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, []);

  if (!ready) {
    // You can customize this splash/loading screen
    return (
      <div
        role="status"
        aria-label="Loading"
        className="min-h-screen flex items-center justify-center bg-white"
      >
        <div className="h-6 w-6 rounded-full border-2 border-slate-200 border-t-primary animate-spin" />
      </div>
    );
  }
  return <App />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Bootloader />
  </StrictMode>
);
