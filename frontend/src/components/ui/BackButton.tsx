import { ArrowLeft } from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";

/**
 * The one back button. Goes to the previous page when this tab has one;
 * when the page was opened directly (shared link, new tab) it goes to
 * `fallback` instead of leaving the app.
 */
export default function BackButton({
  fallback,
  label = "Back",
  preferFallback = false,
}: {
  fallback: string;
  label?: string;
  /** Always go to `fallback` (e.g. "Back to job" from an edit form). */
  preferFallback?: boolean;
}) {
  const navigate = useNavigate();

  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (!preferFallback && idx > 0) navigate(-1);
    else navigate(fallback);
  };

  return (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex items-center gap-2 h-9 pl-2.5 pr-3.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50 hover:border-slate-400 transition-colors flex-shrink-0"
    >
      <ArrowLeft size={16} weight="bold" />
      {label}
    </button>
  );
}
