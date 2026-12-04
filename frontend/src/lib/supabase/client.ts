import {
  createClient,
  navigatorLock,
  NavigatorLockAcquireTimeoutError,
} from "@supabase/supabase-js";
import { env } from "../../config/env";
import type { Database } from "../../types/database";

let globalAuthErrorHandler: ((error: any) => Promise<void>) | null = null;

export const setGlobalAuthErrorHandler = (
  handler: (error: any) => Promise<void>
) => {
  globalAuthErrorHandler = handler;
};

const isAuthError = (error: any): boolean => {
  if (!error) return false;

  const errorMessage = error.message?.toLowerCase() || "";
  const errorCode = error.code || "";

  return (
    errorCode === "401" ||
    errorCode === "406" ||
    errorCode === "PGRST301" ||
    errorMessage.includes("jwt") ||
    errorMessage.includes("token") ||
    errorMessage.includes("unauthorized") ||
    errorMessage.includes("authentication") ||
    errorMessage.includes("session") ||
    errorMessage.includes("expired")
  );
};

export const handleApiCall = async <T>(
  apiCall: () => Promise<{ data: T | null; error: any }>
): Promise<{ data: T | null; error: any }> => {
  try {
    const result = await apiCall();

    if (result.error && isAuthError(result.error)) {
      if (globalAuthErrorHandler) {
        await globalAuthErrorHandler(result.error);
      }
    }

    return result;
  } catch (error) {
    if (isAuthError(error) && globalAuthErrorHandler) {
      await globalAuthErrorHandler(error);
    }

    return {
      data: null,
      error: error || { message: "Unknown error occurred" },
    };
  }
};

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

/**
 * Auth lock with a ceiling.
 *
 * supabase-js serialises auth work behind a Web Lock shared by every tab
 * on this origin, and by default waits for it forever (timeout -1). If any
 * tab stops releasing it — a frozen background tab, a deadlocked callback —
 * every new tab hangs on its first getSession() and the app never renders.
 * Here we wait at most LOCK_TIMEOUT_MS, then run the operation unlocked.
 * The worst case of that fallback is two tabs refreshing a token at once,
 * which Supabase tolerates (refresh-token reuse interval).
 */
const LOCK_TIMEOUT_MS = 5000;

const authLock = async <R>(
  name: string,
  acquireTimeout: number,
  fn: () => Promise<R>
): Promise<R> => {
  // acquireTimeout >= 0 means "give up if busy" (e.g. the background
  // refresh tick uses 0). supabase-js expects the timeout error there and
  // skips that run, so leave those calls untouched.
  if (acquireTimeout >= 0) {
    return navigatorLock(name, acquireTimeout, fn);
  }

  // acquireTimeout -1 means "wait forever": cap it.
  let acquired = false;
  try {
    return await navigatorLock(name, LOCK_TIMEOUT_MS, () => {
      acquired = true;
      return fn();
    });
  } catch (error) {
    const timedOut =
      !acquired &&
      (error instanceof NavigatorLockAcquireTimeoutError ||
        (error as any)?.isAcquireTimeout ||
        (error as any)?.name === "AbortError");
    if (timedOut) {
      console.warn(`[auth] "${name}" busy for ${LOCK_TIMEOUT_MS}ms, continuing without it`);
      return await fn();
    }
    throw error;
  }
};

const globalForSupabase = globalThis as unknown as {
  supabase: any;
  supabaseInitialized: boolean;
};

let supabase: any = null;

if (!globalForSupabase.supabase || !globalForSupabase.supabaseInitialized) {
  globalForSupabase.supabase = createClient<Database>(
    supabaseUrl,
    supabaseAnonKey,
    {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        debug: false,
        storageKey: 'sb-mucwmuqcxqngimiueszx-auth-token',
        lock: authLock,
      },
      global: {
        headers: {
          "X-Client-Info": "talentbrains-web-app",
        },
      },
    }
  );

  globalForSupabase.supabaseInitialized = true;
}

supabase = globalForSupabase.supabase;

export { supabase };
export default supabase;
