import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Brain,
  LogOut,
  Menu,
  Settings,
  User,
  X,
  Home,
  Briefcase,
  Users,
  Shield,
  Target,
  Eye,
  MessageSquare,
  Check,
  BarChart2,
} from "lucide-react";
import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth, useUserData } from "../../hooks/useAuth";
import { sessionManager } from "../../utils/sessionManager";
import { useHoverPrefetch, usePrefetch } from "../../hooks/usePrefetch";

import { AnimatePresence, motion } from "framer-motion";
import AuthModal from "../auth/AuthModal";
import CompanyLogo from "../profile/CompanyLogo";
import { Skeleton } from "../ui/Skeleton";

/**
 * Notification kinds. Tone comes from the product's three hues only —
 * green for good news, blue for activity, slate for housekeeping — and
 * two kinds are allowed to share a hue because the glyph, not the color,
 * is what tells them apart. Adding a fourth hue to label a fourth
 * category is how a notification list turns into a color chart.
 */
const NOTIFICATION_KINDS: Record<
  string,
  { Icon: LucideIcon; tone: string }
> = {
  match: { Icon: Target, tone: "status-positive" },
  application: { Icon: Eye, tone: "status-info" },
  message: { Icon: MessageSquare, tone: "status-info" },
  system: { Icon: Check, tone: "status-neutral" },
};

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const location = useLocation();

  const notifications = [
    {
      id: 1,
      type: 'match',
      title: "New Job Match",
      text: "Senior Frontend Developer at TechCorp matches your profile",
      time: "2 minutes ago",
      unread: true,
      avatar: "https://api.dicebear.com/6.x/initials/svg?seed=TechCorp"
    },
    {
      id: 2,
      type: 'application',
      title: "Application Viewed",
      text: "Your application for UI/UX Designer was reviewed by the hiring team",
      time: "1 hour ago",
      unread: true,
      avatar: "https://api.dicebear.com/6.x/initials/svg?seed=Company"
    },
    {
      id: 3,
      type: 'message',
      title: "Interview Request",
      text: 'Acme Inc wants to schedule an interview for the Full Stack position',
      time: "3 hours ago",
      unread: false,
      avatar: "https://api.dicebear.com/6.x/initials/svg?seed=Acme"
    },
    {
      id: 4,
      type: 'system',
      title: "Profile Update",
      text: "Your profile has been successfully updated and is now live",
      time: "1 day ago",
      unread: false,
      avatar: null
    }
  ];

  const unreadCount = notifications.filter((n) => n.unread).length;

  const { isAuthenticated, profile, signOut, user, profileCompletionStatus } = useAuth();
  const { data: userData, isLoading: isUserDataLoading } = useUserData(user?.id);
  const { onJobsLinkHover } = useHoverPrefetch();
  const { prefetchAllJobs, prefetchDashboard } = usePrefetch();

  // Check if we're still loading user data
  const isLoadingUserInfo = isAuthenticated && (!profile || isUserDataLoading);

  // Prefetch handler for navigation items
  const handleNavHover = useCallback((path: string) => {
    if (path === '/jobs' || path === '/talent/jobs') {
      onJobsLinkHover();
    } else if (path === '/talent' && user?.id) {
      prefetchDashboard('talent', user.id);
    } else if (path === '/company' && user?.id) {
      prefetchDashboard('company', user.id);
    }
  }, [onJobsLinkHover, prefetchDashboard, user?.id]);

  // Get display name based on role - only return real data, no placeholders
  const getDisplayName = () => {
    // Company accounts are shown by the company's name (companies.name),
    // not the person managing the account (profiles.full_name).
    if (profile?.role === "company") {
      if (userData?.company?.name?.trim()) return userData.company.name;
      const m = user?.user_metadata;
      if (m?.company_name?.trim()) return m.company_name;
      if (m?.companyName?.trim()) return m.companyName;
    }

    // 1. Check profile state (best for real-time updates)
    if (profile?.full_name?.trim()) return profile.full_name;

    // 2. Check ANY possible metadata key from the signup form
    const meta = user?.user_metadata;
    if (meta?.full_name?.trim()) return meta.full_name;
    if (meta?.fullName?.trim()) return meta.fullName;
    if (meta?.company_name?.trim()) return meta.company_name;
    if (meta?.companyName?.trim()) return meta.companyName;

    // 3. Fallback to loaded company data
    if (userData?.company?.name) return userData.company.name;

    return null;
  };

  const displayName = getDisplayName();



  // Get avatar URL - only return real data, no placeholders
  const getAvatarUrl = () => {
    if (!profile) return null;
    return profile.avatar_url || null;
  };

  const avatarUrl = getAvatarUrl();

  // Get the appropriate home URL based on user role
  const getHomeUrl = () => {
    if (!isAuthenticated || !profile) {
      return "/";
    }

    switch (profile.role) {
      case "talent":
        return "/talent";
      case "company":
        return "/company";
      case "admin":
        return "/admin";
      default:
        return "/";
    }
  };

  // Get navigation items based on user role
  const getNavigationItems = () => {
    if (!isAuthenticated || !profile) {
      return []; // No navigation items for public users - they'll use the cards instead
    }

    switch (profile.role) {
      case "talent":
        return [
          { name: "Dashboard", path: "/talent", icon: Home },
          { name: "Find Jobs", path: "/jobs", icon: Briefcase },
          { name: "My Applications", path: "/talent/applications", icon: User },
        ];
      case "company":
        return [
          { name: "Dashboard", path: "/company", icon: Home },
          { name: "My Jobs", path: "/company/jobs", icon: Briefcase },
          { name: "Applicants", path: "/company/applicants", icon: User },
          { name: "Analytics", path: "/company/analytics", icon: BarChart2 },
        ];
      case "admin":
        return [
          { name: "Dashboard", path: "/admin", icon: Shield },
          { name: "All Jobs", path: "/jobs", icon: Briefcase },
          { name: "All Talent", path: "/talents", icon: Users },
        ];
      default:
        return [];
    }
  };

  const navigationItems = getNavigationItems();

  const handleAuthClick = (mode: "signin" | "signup") => {
    if (isAuthenticated) return; // Prevent opening modal if already signed in
    sessionManager.clearAllAuthData();
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    await signOut();
    setIsProfileMenuOpen(false);
  };

  // Close the account menu on outside click, Escape, or navigation.
  const profileMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isProfileMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) setIsProfileMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsProfileMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [isProfileMenuOpen]);
  useEffect(() => {
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);
  }, [location.pathname]);

  const accountLabel =
    displayName ||
    (profileCompletionStatus.needsCompletion
      ? "Complete profile"
      : profileCompletionStatus.lastChecked === null && !profile?.full_name
        ? "Setting up…"
        : "Account");
  const initial = (displayName || profile?.full_name || (profile?.role === "company" ? "C" : "U")).charAt(0).toUpperCase();

  const AccountAvatar = ({ size }: { size: "sm" | "md" }) => {
    const box = size === "sm" ? "w-8 h-8 text-sm" : "w-10 h-10 text-base";
    const shape = profile?.role === "company" ? "rounded-lg" : "rounded-full";
    if (avatarUrl && profile?.role === "company")
      return (
        <div className={`${box} ${shape} overflow-hidden border border-slate-200 bg-white`}>
          <CompanyLogo avatarUrl={avatarUrl} companyName={displayName || "Company"} size="sm" className="w-full h-full" />
        </div>
      );
    if (avatarUrl) return <img src={avatarUrl} alt="" className={`${box} ${shape} object-cover border border-slate-200`} />;
    return (
      <div className={`${box} ${shape} bg-blue-50 border border-blue-100 text-primary font-semibold flex items-center justify-center`}>
        {initial}
      </div>
    );
  };

  const menuLinks = [
    { to: "/profile", label: profile?.role === "company" ? "Company profile" : "My profile", icon: User },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-md z-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo - Smart Home Redirect */}
            <Link
              to={getHomeUrl()}
              className="group flex items-center gap-2.5"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary transition-shadow duration-300 group-hover:shadow-[0_4px_14px_-2px_hsl(var(--primary)/0.45)]">
                <Brain className="h-[17px] w-[17px] text-white" strokeWidth={2.1} />
              </div>
              <span className="display text-[17px] font-bold tracking-tighter text-slate-900">
                Talent<span className="text-primary">Brains</span>
              </span>
            </Link>

            {/* Desktop Navigation */}
            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-3">
                {/* Navigation Menu */}
                <nav className="flex items-center gap-1">
                  {navigationItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path ||
                      (item.path !== "/" && location.pathname.startsWith(item.path));

                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onMouseEnter={() => handleNavHover(item.path)}
                        aria-current={isActive ? "page" : undefined}
                        className={`relative flex items-center gap-2 h-9 px-3 rounded-lg text-sm font-medium transition-colors ${isActive
                          ? "text-slate-900 bg-slate-100"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                          }`}
                      >
                        <Icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-slate-500"}`} />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </nav>

                <div className="h-6 w-px bg-slate-200"></div>

                <div className="relative">
                  <button
                    onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                    aria-label={`Notifications, ${unreadCount} unread`}
                    aria-expanded={isNotificationsOpen}
                    className={`relative p-2 rounded-lg transition-colors duration-200 ${
                      isNotificationsOpen
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <Bell className="h-5 w-5" strokeWidth={1.9} />
                    {unreadCount > 0 && (
                      <span className="absolute right-1.5 top-1.5 h-[7px] w-[7px] rounded-full bg-status-caution ring-2 ring-white" />
                    )}
                  </button>
                  <AnimatePresence>
                    {isNotificationsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.985 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        style={{ transformOrigin: "top right" }}
                        className="absolute right-0 z-20 mt-3 w-[400px] overflow-hidden rounded-2xl border border-slate-200 bg-white elev-3"
                      >
                        {/* Header — type carries the hierarchy, not a slab of brand color */}
                        <div className="flex items-baseline justify-between border-b border-slate-100 px-5 pb-3 pt-4">
                          <div className="flex items-baseline gap-2.5">
                            <h3 className="display text-[15px] font-semibold text-slate-900">
                              Notifications
                            </h3>
                            {unreadCount > 0 && (
                              <span className="num text-[11px] font-medium text-slate-400">
                                {unreadCount} unread
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => setIsNotificationsOpen(false)}
                            aria-label="Close notifications"
                            className="-mr-1.5 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900"
                          >
                            <X size={15} strokeWidth={2.2} />
                          </button>
                        </div>

                        {/* List */}
                        <div className="max-h-[22rem] overflow-y-auto">
                          {notifications.length > 0 ? (
                            <ul className="divide-y divide-slate-100">
                              {notifications.map((notif, i) => {
                                const { Icon, tone } =
                                  NOTIFICATION_KINDS[notif.type] ?? NOTIFICATION_KINDS.system;

                                return (
                                  <motion.li
                                    key={notif.id}
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                      delay: 0.03 + i * 0.035,
                                      duration: 0.22,
                                      ease: "easeOut",
                                    }}
                                    className={`${tone} group cursor-pointer px-5 py-3.5 transition-colors hover:bg-slate-50`}
                                  >
                                    <div className="flex items-start gap-3">
                                      {/* Who it is from comes first; what kind of event it
                                          is rides as a small solid mark on the corner. One
                                          filled disc beats a row of tinted icon boxes. */}
                                      <div className="relative flex-none">
                                        {notif.avatar ? (
                                          <img
                                            src={notif.avatar}
                                            alt=""
                                            className="h-9 w-9 rounded-xl bg-slate-100 object-cover"
                                          />
                                        ) : (
                                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100">
                                            <Icon
                                              className="h-4 w-4 text-slate-500"
                                              strokeWidth={2.1}
                                            />
                                          </div>
                                        )}
                                        {notif.avatar && (
                                          <span className="glyph-solid absolute -bottom-1 -right-1 h-[18px] w-[18px] ring-2 ring-white">
                                            <Icon className="h-[10px] w-[10px]" strokeWidth={2.8} />
                                          </span>
                                        )}
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-baseline justify-between gap-3">
                                          <p className="display truncate text-[13.5px] font-semibold text-slate-900">
                                            {notif.title}
                                          </p>
                                          <time className="num flex-none text-[11px] text-slate-400">
                                            {notif.time}
                                          </time>
                                        </div>
                                        <p className="mt-1 text-[12.5px] leading-[1.5] text-slate-500">
                                          {notif.text}
                                        </p>
                                      </div>

                                      {/* Unread is a state, not a category — one brand dot,
                                          never a tinted row or a colored edge. */}
                                      <span
                                        className={`mt-2 h-[6px] w-[6px] flex-none rounded-full ${
                                          notif.unread ? "bg-primary" : "bg-transparent"
                                        }`}
                                      />
                                    </div>
                                  </motion.li>
                                );
                              })}
                            </ul>
                          ) : (
                            <div className="px-6 py-12 text-center">
                              <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50">
                                <Bell className="h-[18px] w-[18px] text-slate-300" strokeWidth={1.9} />
                              </div>
                              <h4 className="display text-[14px] font-semibold text-slate-900">
                                Nothing new
                              </h4>
                              <p className="mx-auto mt-1 max-w-[16rem] text-[12.5px] leading-[1.55] text-slate-500">
                                Matches, application updates and messages will land here.
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Footer */}
                        {notifications.length > 0 && (
                          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5">
                            <button className="text-[12px] font-semibold text-slate-500 transition-colors hover:text-slate-900">
                              Mark all read
                            </button>
                            <button className="group inline-flex items-center gap-1 text-[12px] font-semibold text-primary transition-colors hover:text-primary-hover">
                              View all
                              <span className="transition-transform duration-200 group-hover:translate-x-0.5">
                                &rarr;
                              </span>
                            </button>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Account menu */}
                <div className="relative" ref={profileMenuRef}>
                  <button
                    onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                    aria-haspopup="menu"
                    aria-expanded={isProfileMenuOpen}
                    className={`flex items-center gap-2 h-10 pl-1 pr-2 rounded-lg border transition-colors ${
                      isProfileMenuOpen ? "border-slate-300 bg-slate-50" : "border-transparent hover:border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {isLoadingUserInfo ? <Skeleton variant="circular" className="w-8 h-8" /> : <AccountAvatar size="sm" />}
                    {isLoadingUserInfo ? (
                      <Skeleton className="h-4 w-20" />
                    ) : (
                      <span
                        className={`max-w-[10rem] truncate text-sm font-medium ${
                          profileCompletionStatus.needsCompletion && !displayName ? "text-primary" : "text-slate-900"
                        }`}
                      >
                        {accountLabel}
                      </span>
                    )}
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform ${isProfileMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  <AnimatePresence>
                    {isProfileMenuOpen && (
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-slate-300 shadow-lg overflow-hidden"
                      >
                        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
                          <AccountAvatar size="md" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{accountLabel}</p>
                            <p className="text-sm text-slate-500 truncate">{profile?.email || user?.email}</p>
                          </div>
                        </div>

                        {profileCompletionStatus.needsCompletion && (
                          <Link
                            to="/profile"
                            role="menuitem"
                            className="block mx-2 mt-2 px-3 py-2 rounded-lg bg-blue-50 text-sm text-primary font-medium hover:bg-blue-100"
                          >
                            Finish setting up your profile →
                          </Link>
                        )}

                        <div className="p-1.5">
                          {menuLinks.map((l) => {
                            const Icon = l.icon;
                            const active = location.pathname === l.to;
                            return (
                              <Link
                                key={l.to}
                                to={l.to}
                                role="menuitem"
                                className={`flex items-center gap-2.5 h-9 px-2.5 rounded-lg text-sm transition-colors ${
                                  active ? "bg-slate-100 text-slate-900 font-medium" : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                                }`}
                              >
                                <Icon className="h-4 w-4 text-slate-500" />
                                {l.label}
                              </Link>
                            );
                          })}
                        </div>

                        <div className="p-1.5 border-t border-slate-200">
                          <button
                            onClick={handleSignOut}
                            role="menuitem"
                            className="flex items-center gap-2.5 w-full h-9 px-2.5 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <LogOut className="h-4 w-4" />
                            Sign out
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              <div className="hidden md:flex items-center space-x-4">
                {/* Public Navigation */}
                <nav className="flex items-center space-x-1 mr-4">
                  {navigationItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;

                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                          ? "bg-primary-light text-primary shadow-sm"
                          : "text-gray-600 hover:text-primary hover:bg-gray-50"
                          }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </nav>

                <button
                  onClick={() => handleAuthClick("signin")}
                  className="px-4 py-2 text-gray-600 hover:text-primary transition-colors font-medium"
                >
                  Sign In
                </button>
                <button
                  onClick={() => handleAuthClick("signup")}
                  className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-all duration-200 font-medium"
                >
                  Get Started
                </button>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 text-gray-600 hover:text-primary transition-colors"
            >
              {isMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>

          {/* Mobile Navigation */}
          <AnimatePresence>
            {isMenuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="md:hidden py-4 border-t border-gray-200 bg-gray-50"
              >
                {isAuthenticated ? (
                  <div className="space-y-3 px-4">
                    {/* User info card */}
                    <div className="bg-white rounded-2xl shadow-lg p-4 border border-gray-100">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          {isLoadingUserInfo ? (
                            <Skeleton variant="circular" className="w-12 h-12" />
                          ) : profile?.role === 'company' ? (
                            <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-primary-light shadow-md">
                              {avatarUrl ? (
                                <CompanyLogo
                                  avatarUrl={avatarUrl}
                                  companyName={displayName || 'Company'}
                                  size="lg"
                                  className="w-full h-full"
                                />
                              ) : (
                                <div className="w-full h-full bg-primary flex items-center justify-center text-white text-xl font-bold">
                                  {displayName ? displayName.charAt(0).toUpperCase() : (profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'C')}
                                </div>
                              )}
                            </div>
                          ) : avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt={displayName || profile?.full_name || 'User'}
                              className="w-12 h-12 rounded-full object-cover ring-2 ring-white shadow-sm"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white font-bold ring-2 ring-white shadow-sm">
                              {displayName ? displayName.charAt(0).toUpperCase() : (profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'U')}
                            </div>
                          )}
                          {!isLoadingUserInfo && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-status-positive border-2 border-white rounded-full"></div>
                          )}
                        </div>
                        <div>
                          {isLoadingUserInfo ? (
                            <div className="space-y-2">
                              <Skeleton className="h-4 w-24" />
                              <Skeleton className="h-3 w-16" />
                            </div>
                          ) : (
                            <>
                              <p className={`font-bold ${profileCompletionStatus.needsCompletion ? "text-blue-600" : "text-gray-900"}`}>
                                {displayName || (profileCompletionStatus.needsCompletion ? 'Complete Profile' : (profileCompletionStatus.lastChecked === null && !profile?.full_name) ? 'Setting up...' : 'Account')}
                              </p>
                              <p className={`text-sm capitalize ${profileCompletionStatus.needsCompletion ? "text-status-critical font-bold" : "text-gray-500"}`}>
                                {profileCompletionStatus.needsCompletion ? "Action Required" : `${profile?.role} Account`}
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Navigation items */}
                    {navigationItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = location.pathname === item.path ||
                        (item.path !== "/" && location.pathname.startsWith(item.path));

                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`flex items-center gap-3 h-11 px-3 rounded-lg text-sm font-medium transition-colors ${isActive
                            ? "bg-white text-slate-900 border border-slate-300 shadow-sm"
                            : "text-slate-700 hover:bg-white"
                            }`}
                          onClick={() => setIsMenuOpen(false)}
                        >
                          <Icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-slate-500"}`} />
                          {item.name}
                        </Link>
                      );
                    })}

                    <div className="border-t border-slate-200 pt-2 space-y-1">
                      {menuLinks.map((l) => {
                        const Icon = l.icon;
                        return (
                          <Link
                            key={l.to}
                            to={l.to}
                            onClick={() => setIsMenuOpen(false)}
                            className="flex items-center gap-3 h-11 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-white"
                          >
                            <Icon className="h-4 w-4 text-slate-500" />
                            {l.label}
                          </Link>
                        );
                      })}
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-3 h-11 px-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 px-4">
                    {/* Public Navigation */}
                    {navigationItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = location.pathname === item.path;

                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`flex items-center space-x-3 px-4 py-3 transition-colors rounded-xl shadow-sm border ${isActive
                            ? "bg-primary-light text-primary border-primary-light"
                            : "bg-white text-gray-700 hover:bg-gray-50 border-gray-100"
                            }`}
                          onClick={() => setIsMenuOpen(false)}
                        >
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isActive ? "bg-primary/10" : "bg-gray-100"
                            }`}>
                            <Icon className={`h-5 w-5 ${isActive ? "text-primary" : "text-gray-600"}`} />
                          </div>
                          <div>
                            <span className="font-semibold">{item.name}</span>
                          </div>
                        </Link>
                      );
                    })}

                    <div className="border-t border-gray-200 pt-3 space-y-2">
                      <button
                        onClick={() => {
                          handleAuthClick("signin");
                          setIsMenuOpen(false);
                        }}
                        className="w-full px-4 py-3 text-gray-700 hover:bg-gray-100 transition-colors rounded-xl border border-gray-200 font-medium"
                      >
                        Sign In
                      </button>
                      <button
                        onClick={() => {
                          handleAuthClick("signup");
                          setIsMenuOpen(false);
                        }}
                        className="w-full px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary-hover transition-all duration-200 font-medium shadow-lg"
                      >
                        Get Started
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultMode={authMode}
      />
    </>
  );
}
