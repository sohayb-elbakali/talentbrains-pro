import { ReactNode, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Warning, Info, WarningCircle, CheckCircle, X } from "@phosphor-icons/react";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string | ReactNode;
  confirmText?: string;
  cancelText?: string;
  confirmButtonClass?: string;
  type?: "info" | "warning" | "danger" | "success";
}

const TYPES = {
  danger: {
    icon: WarningCircle,
    iconWrap: "bg-red-50 text-red-600",
    button: "bg-red-600 hover:bg-red-700 focus-visible:ring-red-600",
  },
  warning: {
    icon: Warning,
    iconWrap: "bg-slate-100 text-slate-700",
    button: "bg-slate-900 hover:bg-slate-800 focus-visible:ring-slate-900",
  },
  success: {
    icon: CheckCircle,
    iconWrap: "bg-emerald-50 text-emerald-600",
    button: "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-600",
  },
  info: {
    icon: Info,
    iconWrap: "bg-blue-50 text-primary",
    button: "bg-primary hover:bg-primary/90 focus-visible:ring-primary",
  },
};

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmButtonClass,
  type = "info",
}: ConfirmationModalProps) {
  const config = TYPES[type] ?? TYPES.info;
  const Icon = config.icon;
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Escape closes; focus starts on Cancel so Enter never confirms by accident.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    cancelRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-slate-900/40"
            onClick={onClose}
          />

          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="relative w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl"
          >
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute top-3 right-3 w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <X size={16} />
            </button>

            <div className="p-6 flex gap-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${config.iconWrap}`}>
                <Icon size={20} weight="bold" />
              </div>
              <div className="min-w-0 pr-6">
                <h3 id="confirm-title" className="text-base font-semibold text-slate-900">
                  {title}
                </h3>
                <div id="confirm-message" className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {message}
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-6 py-4 bg-slate-50 border-t border-slate-200 rounded-b-xl">
              <button
                ref={cancelRef}
                onClick={onClose}
                className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors"
              >
                {cancelText}
              </button>
              <button
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`h-10 px-4 rounded-lg text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                  confirmButtonClass || config.button
                }`}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
