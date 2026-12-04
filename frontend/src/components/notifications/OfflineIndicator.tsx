import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff, Wifi } from 'lucide-react';

/**
 * Persistent offline indicator that shows at the top of the page
 */
export default function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowReconnected(true);
      
      // Hide reconnected message after 3 seconds
      setTimeout(() => {
        setShowReconnected(false);
      }, 3000);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <AnimatePresence>
      {(!isOnline || showReconnected) && (
        <motion.div
          initial={{ y: '-100%' }}
          animate={{ y: 0 }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className={`${
            isOnline ? 'status-positive' : 'status-critical'
          } fixed left-0 right-0 top-0 z-50`}
        >
          {/* A connectivity bar is infrastructure, not an announcement: a
              near-black strip with a single tinted glyph, so it never
              competes with the page it sits above. */}
          <div className="bg-slate-900 px-4 py-2 text-white">
            <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" style={{ color: 'var(--s)' }} strokeWidth={2.4} />
              ) : (
                <WifiOff className="h-3.5 w-3.5" style={{ color: 'var(--s)' }} strokeWidth={2.4} />
              )}
              <span className="text-[12.5px] font-medium tracking-tight">
                {isOnline ? 'Back online' : 'No internet connection'}
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
