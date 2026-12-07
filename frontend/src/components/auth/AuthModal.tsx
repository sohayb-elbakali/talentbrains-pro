import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowClockwise,
  ArrowRight,
  Brain,
  Buildings,
  CheckCircle,
  Envelope,
  Eye,
  EyeSlash,
  Lock,
  User,
  UserCircle,
  WifiX,
  X,
} from "@phosphor-icons/react";
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { notify } from "../../utils/notify";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useNetworkStatus } from "../../hooks/useNetworkResilience";
import Button from "../ui/Button";
import Input from "../ui/Input";
import { cn } from "../../lib/utils";
import { AuthFormLoadingSkeleton } from "./AuthModalSkeleton";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: "signin" | "signup";
  defaultUserType?: "talent" | "company";
}

const SIDE_COPY = {
  signin: {
    title: "Welcome back.",
    text: "Pick up where you left off: your matches, applications and pipeline are waiting.",
    points: ["Your matches, updated", "Every application in one place", "Clear next steps"],
  },
  talent: {
    title: "Get matched on what you can do.",
    text: "Build your profile once and see which jobs fit you, and why.",
    points: ["Match scores with reasons", "Star your best skills", "Track every application"],
  },
  company: {
    title: "Hire for skills, faster.",
    text: "Post a job and get talents ranked by how well they fit it.",
    points: ["Ranked candidate matches", "A tidy hiring pipeline", "Analytics from real data"],
  },
};

function passwordStrength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  const labels = ["Too short", "Weak", "Okay", "Good", "Strong"];
  const colors = ["bg-brick-600", "bg-brick-600", "bg-ink-400", "bg-blue-600", "bg-pine-600"];
  const score = pw.length < 6 ? 0 : Math.max(1, s);
  return { score, label: labels[score], color: colors[score] };
}

export default function AuthModal({ isOpen, onClose, defaultMode = "signin", defaultUserType = "talent" }: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">(defaultMode);
  const [userType, setUserType] = useState<"talent" | "company">(defaultUserType);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    fullName: "",
    companyName: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const { signIn, signUp, loading, isAuthenticated, profile } = useAuth();
  const { isOnline } = useNetworkStatus();
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setMode(defaultMode);
      setUserType(defaultUserType);
      setErrors({});
      setSubmissionError(null);
      setFormData((prev) => ({ ...prev, password: "", confirmPassword: "" }));
    }
  }, [isOpen, defaultMode, defaultUserType]);

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      onClose();
    }
  }, [isAuthenticated, isOpen, onClose]);

  // Escape closes; lock page scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !isSubmitting && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, isSubmitting, onClose]);

  const switchMode = (m: "signin" | "signup") => {
    setMode(m);
    setErrors({});
    setSubmissionError(null);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.email) {
      newErrors.email = "Enter your email";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "That email doesn't look right";
    }

    if (!formData.password) {
      newErrors.password = "Enter your password";
    } else if (formData.password.length < 6) {
      newErrors.password = "Use at least 6 characters";
    }

    if (mode === "signup") {
      if (!formData.fullName) newErrors.fullName = "Enter your name";
      if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Passwords don't match";
      if (userType === "company" && !formData.companyName) newErrors.companyName = "Enter your company name";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    if (!isOnline) {
      setSubmissionError("No internet connection. Please check your network and try again.");
      notify.showError("No internet connection");
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);

    const maxRetries = 2;
    let attempt = 0;

    const attemptSubmission = async (): Promise<boolean> => {
      try {
        if (mode === "signin") {
          const result = await signIn(formData.email, formData.password);
          if (result && result.success) {
            onClose();
            setTimeout(() => {
              if (profile?.role === "company") {
                navigate("/company");
              } else if (profile?.role === "talent") {
                navigate("/talent");
              } else if (profile?.role === "admin") {
                navigate("/admin");
              } else {
                navigate("/dashboard");
              }
            }, 500);
            return true;
          } else {
            const errorMessage = result?.error?.message || "";
            if (errorMessage.includes("fetch") || errorMessage.includes("network") || !navigator.onLine) {
              throw new Error("Network error");
            }
            notify.showError(errorMessage || "Sign in failed");
            return false;
          }
        } else {
          const userData: any = {
            full_name: formData.fullName,
            role: userType,
          };
          if (userType === "company") {
            userData.company_name = formData.companyName;
          }

          const result = await signUp(formData.email, formData.password, userData);
          if (result && result.success) {
            onClose();
            navigate("/profile-completion");
            return true;
          } else {
            const errorMessage = result?.error?.message || "";
            if (errorMessage.includes("fetch") || errorMessage.includes("network") || !navigator.onLine) {
              throw new Error("Network error");
            }
            notify.showError(errorMessage || "Sign up failed. Please try again.");
            return false;
          }
        }
      } catch (error: any) {
        if (attempt < maxRetries && (error.message === "Network error" || !navigator.onLine)) {
          attempt++;
          setRetryCount(attempt);
          await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, attempt - 1)));
          if (navigator.onLine) {
            return attemptSubmission();
          }
        }

        setSubmissionError("Connection error. Please check your network and try again.");
        notify.showError("Connection error. Please try again.");
        return false;
      }
    };

    await attemptSubmission();
    setIsSubmitting(false);
    setRetryCount(0);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
    if (submissionError) setSubmissionError(null);
  };

  if (!isOpen) return null;

  const copy = mode === "signin" ? SIDE_COPY.signin : SIDE_COPY[userType];
  const strength = passwordStrength(formData.password);

  return createPortal(
    <div
      className="fixed inset-0 bg-ink-950/55 backdrop-blur-[3px] flex items-center justify-center z-[9999] p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !isSubmitting && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-4xl max-h-[92vh] bg-white rounded-xl border border-line elev-3 overflow-hidden relative grid grid-cols-1 md:grid-cols-[0.9fr_1fr]"
      >
        {/* Left: brand panel. Same language as the landing CTA: flat ink,
            one blue light from the top, a faint grid. No blobs, no gradient fill. */}
        <div className="relative isolate hidden md:flex flex-col justify-between overflow-hidden bg-ink-950 bg-[radial-gradient(70%_55%_at_30%_0%,rgb(37_99_235/0.38),transparent_75%)] p-9 text-white">
          <div
            className="absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_70%)]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgb(255 255 255 / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.05) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
            aria-hidden
          />

          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
              <Brain size={20} />
            </span>
            <span className="text-lg font-semibold">
              Talent<span className="text-blue-300">Brains</span>
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode === "signin" ? "signin" : userType}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">{copy.title}</h2>
              <p className="mt-3 text-[#EDEBE6]/75 leading-relaxed">{copy.text}</p>
              <ul className="mt-6 space-y-3 text-[#EDEBE6]">
                {copy.points.map((p) => (
                  <li key={p} className="flex items-center gap-2.5 text-sm">
                    <CheckCircle size={18} weight="fill" className="text-pine-300 flex-shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          {/* Mini match preview */}
          <div className="rounded-lg bg-white/[0.04] border border-white/10 p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full border-[3px] border-pine-300 text-white font-semibold text-sm tabular-nums flex items-center justify-center">
              92
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">Strong match</p>
              <p className="text-xs text-ink-400 truncate">React · TypeScript · 5 yrs experience</p>
            </div>
          </div>
        </div>

        {/* Right: form */}
        <div className="relative flex flex-col max-h-[92vh] overflow-y-auto">
          <AnimatePresence>
            {!isOnline && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="bg-ink-900 text-white px-4 py-2.5 flex items-center justify-center gap-2 text-sm font-medium"
              >
                <WifiX size={18} weight="bold" /> No internet connection
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-9 h-9 flex items-center justify-center rounded-lg text-ink-500 hover:text-ink-900 hover:bg-sunken"
            aria-label="Close"
          >
            <X size={20} />
          </button>

          <div className="p-6 sm:p-9">
            {isSubmitting && retryCount > 0 ? (
              <div className="py-8">
                <AuthFormLoadingSkeleton />
                <p className="text-center text-sm text-ink-500 mt-4">Retrying… (attempt {retryCount + 1})</p>
              </div>
            ) : (
              <>
                {/* Mode switch */}
                <div role="tablist" className="inline-flex p-1 rounded-lg bg-sunken mb-7">
                  {(["signin", "signup"] as const).map((m) => (
                    <button
                      key={m}
                      role="tab"
                      type="button"
                      aria-selected={mode === m}
                      disabled={isSubmitting}
                      onClick={() => switchMode(m)}
                      className={cn(
                        "relative h-9 px-4 rounded-md text-sm font-semibold transition-colors",
                        mode === m ? "text-ink-900" : "text-ink-500 hover:text-ink-900"
                      )}
                    >
                      {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-md bg-white elev-1" />}
                      <span className="relative">{m === "signin" ? "Sign in" : "Create account"}</span>
                    </button>
                  ))}
                </div>

                <h1 id="auth-title" className="text-2xl font-semibold tracking-tight text-ink-900">
                  {mode === "signin" ? "Sign in to your account" : "Create your account"}
                </h1>
                <p className="text-ink-500 mt-1 mb-6">
                  {mode === "signin" ? "Good to see you again." : "It's quick. You'll finish your profile right after."}
                </p>

                <AnimatePresence>
                  {submissionError && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-4 p-3 bg-brick-50 rounded-lg flex items-start gap-3"
                    >
                      <WifiX size={20} className="text-brick-600 flex-shrink-0 mt-0.5" weight="bold" />
                      <div className="flex-1">
                        <p className="text-sm text-brick-600 font-medium">{submissionError}</p>
                        <button type="button" onClick={() => setSubmissionError(null)} className="text-sm text-brick-600 mt-1 hover:underline">
                          Dismiss
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {mode === "signup" && (
                    <div>
                      <p className="text-sm font-medium text-ink-700 mb-2">I want to</p>
                      <div role="radiogroup" className="grid grid-cols-2 gap-3">
                        {(
                          [
                            { v: "talent", icon: UserCircle, title: "Find a job", text: "I'm a talent" },
                            { v: "company", icon: Buildings, title: "Hire people", text: "I'm a company" },
                          ] as const
                        ).map((o) => {
                          const on = userType === o.v;
                          return (
                            <button
                              key={o.v}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              onClick={() => setUserType(o.v)}
                              className={cn(
                                "relative text-left rounded-lg border p-3.5 transition-colors",
                                on ? "border-blue-600 bg-blue-50/60 ring-1 ring-blue-600" : "border-line-strong hover:border-ink-400 bg-white"
                              )}
                            >
                              <o.icon size={22} weight={on ? "fill" : "regular"} className={on ? "text-blue-600" : "text-ink-400"} />
                              <span className="block mt-2 text-sm font-semibold text-ink-900">{o.title}</span>
                              <span className="block text-sm text-ink-500">{o.text}</span>
                              {on && <CheckCircle size={18} weight="fill" className="absolute top-3 right-3 text-blue-600" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {mode === "signup" && (
                    <div className={cn("grid gap-4", userType === "company" ? "sm:grid-cols-2" : "grid-cols-1")}>
                      <Input
                        label="Your name"
                        value={formData.fullName}
                        onChange={(e) => handleInputChange("fullName", e.target.value)}
                        placeholder="Jane Doe"
                        autoComplete="name"
                        error={errors.fullName}
                        leftIcon={<User size={18} className="text-ink-400" />}
                        disabled={isSubmitting}
                      />
                      {userType === "company" && (
                        <Input
                          label="Company name"
                          value={formData.companyName}
                          onChange={(e) => handleInputChange("companyName", e.target.value)}
                          placeholder="Acme Inc."
                          autoComplete="organization"
                          error={errors.companyName}
                          leftIcon={<Buildings size={18} className="text-ink-400" />}
                          disabled={isSubmitting}
                        />
                      )}
                    </div>
                  )}

                  <Input
                    label="Email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    error={errors.email}
                    leftIcon={<Envelope size={18} className="text-ink-400" />}
                    disabled={isSubmitting}
                  />

                  <div>
                    <Input
                      label="Password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => handleInputChange("password", e.target.value)}
                      placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      error={errors.password}
                      leftIcon={<Lock size={18} className="text-ink-400" />}
                      rightIcon={showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                      onRightIconClick={() => setShowPassword(!showPassword)}
                      disabled={isSubmitting}
                    />
                    {mode === "signup" && formData.password && !errors.password && (
                      <div className="mt-2 flex items-center gap-3">
                        <div className="flex-1 grid grid-cols-4 gap-1">
                          {[1, 2, 3, 4].map((i) => (
                            <span key={i} className={cn("h-1.5 rounded-full transition-colors", i <= strength.score ? strength.color : "bg-sunken")} />
                          ))}
                        </div>
                        <span className="text-sm text-ink-500 w-16 text-right">{strength.label}</span>
                      </div>
                    )}
                  </div>

                  {mode === "signup" && (
                    <Input
                      label="Confirm password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                      placeholder="Type it again"
                      autoComplete="new-password"
                      error={errors.confirmPassword}
                      leftIcon={<Lock size={18} className="text-ink-400" />}
                      rightIcon={showConfirmPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                      onRightIconClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      disabled={isSubmitting}
                    />
                  )}

                  <div className="pt-2">
                    <Button type="submit" loading={loading || isSubmitting || !!isAuthenticated} disabled={!isOnline || isSubmitting} fullWidth size="lg">
                      {isSubmitting && retryCount > 0 ? (
                        <>
                          <ArrowClockwise size={18} className="mr-2 animate-spin" /> Retrying…
                        </>
                      ) : !isOnline ? (
                        <>
                          <WifiX size={18} className="mr-2" /> Offline
                        </>
                      ) : (
                        <>
                          {mode === "signin" ? "Sign in" : userType === "company" ? "Create company account" : "Create account"}
                          <ArrowRight size={18} className="ml-2" />
                        </>
                      )}
                    </Button>
                  </div>

                  <p className="text-center text-sm text-ink-500 pt-2">
                    {mode === "signin" ? "New to TalentBrains? " : "Already have an account? "}
                    <button
                      type="button"
                      onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
                      disabled={isSubmitting}
                      className="font-semibold text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-50"
                    >
                      {mode === "signin" ? "Create an account" : "Sign in"}
                    </button>
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
