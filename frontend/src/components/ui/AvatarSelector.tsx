import { useEffect, useState } from "react";
import { Check, ImageSquare, LinkSimple, X } from "@phosphor-icons/react";

interface AvatarSelectorProps {
  currentAvatar?: string;
  userName?: string;
  onAvatarSelect: (avatarUrl: string) => void;
  onClose: () => void;
  isCompany?: boolean;
}

const SEEDS = ["Felix", "Aneka", "Luna", "Max", "Sophie", "Charlie", "Bella", "Oliver", "Lucy", "Leo", "Mia", "Jack"];
const PRESETS = SEEDS.map((s) => `https://api.dicebear.com/7.x/avataaars/svg?seed=${s}`);

const initialsUrl = (name: string) =>
  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || "?")}&backgroundColor=2563eb&textColor=ffffff`;

const isHttpUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

/**
 * Pick a picture, see it in the preview, then Save. Nothing changes until Save.
 * Companies only get the logo URL field (no cartoon presets).
 */
export default function AvatarSelector({ currentAvatar, userName = "", onAvatarSelect, onClose, isCompany = false }: AvatarSelectorProps) {
  const [pending, setPending] = useState<string>(currentAvatar || "");
  const [url, setUrl] = useState(currentAvatar && !PRESETS.includes(currentAvatar) ? currentAvatar : "");
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  useEffect(() => setBroken(false), [pending]);

  const trimmed = url.trim();
  const urlInvalid = trimmed !== "" && !isHttpUrl(trimmed);
  const changed = pending !== "" && pending !== (currentAvatar || "");
  const canSave = changed && !broken;
  const initials = userName ? initialsUrl(userName) : "";

  const save = () => {
    if (!canSave) return;
    onAvatarSelect(pending);
    onClose();
  };

  const tile = (src: string, label: string) => {
    const on = pending === src;
    return (
      <button
        key={src}
        type="button"
        onClick={() => setPending(src)}
        aria-pressed={on}
        aria-label={label}
        title={label}
        className={`relative aspect-square rounded-full bg-slate-100 transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
          on ? "ring-2 ring-primary ring-offset-2" : "hover:ring-2 hover:ring-slate-300 hover:ring-offset-2"
        }`}
      >
        <img src={src} alt="" className="w-full h-full rounded-full object-cover" loading="lazy" />
        {on && (
          <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center border-2 border-white">
            <Check size={10} weight="bold" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-dialog-title"
        className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-xl border border-slate-300 shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 id="avatar-dialog-title" className="text-base font-semibold text-slate-900">
            {isCompany ? "Company logo" : "Profile picture"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Preview */}
          <div className="flex items-center gap-4">
            <div
              className={`w-20 h-20 flex-shrink-0 overflow-hidden border border-slate-300 bg-slate-100 flex items-center justify-center ${
                isCompany ? "rounded-xl" : "rounded-full"
              }`}
            >
              {pending && !broken ? (
                <img
                  src={pending}
                  alt="Preview"
                  onError={() => setBroken(true)}
                  className={`w-full h-full ${isCompany ? "object-contain p-1.5 bg-white" : "object-cover"}`}
                />
              ) : (
                <ImageSquare size={28} className="text-slate-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{userName || (isCompany ? "Your company" : "You")}</p>
              <p className="text-sm text-slate-600 mt-0.5">
                {broken
                  ? "That image couldn't be loaded. Check the link."
                  : changed
                  ? "Preview. Click Save to use it."
                  : pending
                  ? "This is your current picture."
                  : isCompany
                  ? "No logo yet. Paste a link below."
                  : "No picture yet. Pick one below."}
              </p>
            </div>
          </div>

          {/* Presets */}
          {!isCompany && (
            <div>
              <p className="text-sm font-medium text-slate-800 mb-3">Pick an avatar</p>
              <div className="grid grid-cols-5 sm:grid-cols-7 gap-3">
                {initials && tile(initials, "Your initials")}
                {PRESETS.map((src, i) => tile(src, `Avatar ${i + 1}`))}
              </div>
            </div>
          )}

          {/* URL */}
          <div>
            <label htmlFor="avatar-url" className="block text-sm font-medium text-slate-800 mb-1.5">
              {isCompany ? "Logo image link" : "Or use your own image link"}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <LinkSimple size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                <input
                  id="avatar-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && trimmed && !urlInvalid) {
                      e.preventDefault();
                      setPending(trimmed);
                    }
                  }}
                  placeholder="https://example.com/picture.png"
                  aria-invalid={urlInvalid}
                  className={`w-full h-10 rounded-lg border bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                    urlInvalid
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                      : "border-slate-300 hover:border-slate-400 focus:border-primary focus:ring-primary/15"
                  }`}
                />
              </div>
              <button
                type="button"
                disabled={!trimmed || urlInvalid || pending === trimmed}
                onClick={() => setPending(trimmed)}
                className="h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Preview
              </button>
            </div>
            <p className={`text-sm mt-1.5 ${urlInvalid ? "text-red-600" : "text-slate-500"}`}>
              {urlInvalid ? "Enter a full link starting with https://" : "A direct link to a PNG, JPG or SVG image."}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!canSave}
            className="h-9 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
