import { useEffect, useState } from 'react';
import { CheckCircle2, CalendarClock, UserCheck, Sparkles, XCircle, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface StatusUpdateNotificationProps {
  status: string;
  jobTitle: string;
  companyName: string;
  onClose: () => void;
}

/**
 * Application status card. Same parts as every toast — plain white card,
 * hairline border, one solid status mark, mono meta line — so a status
 * update and a system toast read as the same product. The card itself
 * stays neutral; only the glyph carries the state.
 */
const STATUS_CONFIG: Record<
  string,
  { Icon: LucideIcon; tone: string; title: string; message: string }
> = {
  reviewed: {
    Icon: UserCheck,
    tone: 'status-info',
    title: 'Application reviewed',
    message: 'The hiring team has looked at your application.',
  },
  interview: {
    Icon: CalendarClock,
    tone: 'status-caution',
    title: 'Interview scheduled',
    message: "You've been invited to interview.",
  },
  offer: {
    Icon: Sparkles,
    tone: 'status-positive',
    title: 'Offer received',
    message: 'An offer is waiting for your response.',
  },
  accepted: {
    Icon: CheckCircle2,
    tone: 'status-positive',
    title: 'Offer accepted',
    message: 'Your acceptance has been confirmed.',
  },
  rejected: {
    Icon: XCircle,
    tone: 'status-critical',
    title: 'Not moving forward',
    message: 'This application was closed by the company.',
  },
};

const FALLBACK = {
  Icon: CheckCircle2,
  tone: 'status-neutral',
  title: 'Status updated',
  message: 'Your application status has changed.',
};

const VISIBLE_MS = 5000;

const StatusUpdateNotification: React.FC<StatusUpdateNotificationProps> = ({
  status,
  jobTitle,
  companyName,
  onClose,
}) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(false), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  const { Icon, tone, title, message } = STATUS_CONFIG[status] ?? FALLBACK;

  return (
    <AnimatePresence onExitComplete={onClose}>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, x: 16, y: -4 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: 16 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className={`${tone} fixed right-4 top-4 z-50 w-full max-w-sm`}
        >
          <div className="elev-3 overflow-hidden rounded-[14px] border border-slate-200 bg-white">
            <div className="flex items-start gap-3 p-3.5">
              <span className="glyph-solid mt-px h-[22px] w-[22px] flex-none">
                <Icon className="h-[13px] w-[13px]" strokeWidth={2.8} />
              </span>

              <div className="min-w-0 flex-1">
                <p className="display text-[13.5px] font-semibold leading-tight text-slate-900">
                  {title}
                </p>
                <p className="mt-1 text-[12.5px] leading-[1.5] text-slate-500">{message}</p>

                <div className="mt-2.5 flex items-baseline gap-1.5 border-t border-slate-100 pt-2.5">
                  <span className="truncate text-[12px] font-semibold text-slate-700">
                    {jobTitle}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                  <span className="meta truncate normal-case">{companyName}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsVisible(false)}
                className="-mr-1 -mt-0.5 flex-none rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <span className="sr-only">Dismiss</span>
                <X className="h-3.5 w-3.5" strokeWidth={2.4} />
              </button>
            </div>

            {/* Time remaining. Neutral — a colored bar across the foot of a
                card is just a colored edge in another orientation. */}
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: VISIBLE_MS / 1000, ease: 'linear' }}
              className="h-px origin-left bg-slate-200"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default StatusUpdateNotification;
