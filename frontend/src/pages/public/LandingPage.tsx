import { useState } from "react";
import Features from "../../components/landing/Features";
import Hero, { type OpenAuth } from "../../components/landing/Hero";
import AuthModal from "../../components/auth/AuthModal";

export default function LandingPage() {
  const [auth, setAuth] = useState<{ open: boolean; mode: "signin" | "signup"; role: "talent" | "company" }>({
    open: false,
    mode: "signup",
    role: "talent",
  });

  const openAuth: OpenAuth = (mode, role = "talent") => setAuth({ open: true, mode, role });

  return (
    <div className="relative min-h-screen bg-white overflow-x-hidden">
      <Hero onOpenAuth={openAuth} />
      <Features onOpenAuth={openAuth} />
      <AuthModal
        isOpen={auth.open}
        onClose={() => setAuth((a) => ({ ...a, open: false }))}
        defaultMode={auth.mode}
        defaultUserType={auth.role}
      />
    </div>
  );
}
