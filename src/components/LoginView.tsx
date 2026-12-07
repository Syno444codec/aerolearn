import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import { AERO_MOTION } from '../design-system/tokens';
import { aeroAudio } from '../lib/audio';
import { validateOnboardingInput } from '../lib/onboarding';
import { UserRole } from '../types/aerolearn';
import { PWAInstallButton } from './PWAControls';
import { AeroInput, AeroPanel } from './ui';

export interface LoginOnboardingSelection {
  university: string;
  course: string;
  studentId: string;
  fullName: string;
}

interface LoginViewProps {
  onGoogleLogin: (
    onboarding: LoginOnboardingSelection,
    options?: { preferRedirect?: boolean }
  ) => Promise<void>;
  onEmailLogin: (
    email: string,
    password: string,
    onboarding: LoginOnboardingSelection
  ) => Promise<void>;
  onEmailRegister: (params: {
    email: string;
    password: string;
    onboarding: LoginOnboardingSelection;
  }) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  onDemoLogin: (
    role: UserRole,
    customName?: string,
    studentId?: string,
    course?: string,
    university?: string
  ) => void;
  authLoading: boolean;
  authError: string | null;
}

const LOGIN_VIDEO_SRC = '/assets/video/aviation-login-loop.mp4';
const LOGIN_FALLBACK_PHOTO = '/assets/aircraft/lockheed-f16/photo.jpg';
let cachedLoginVideoAvailable: boolean | null = null;

const GoogleMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

const AeroCrestMark: React.FC = () => (
  <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className="w-7 h-7">
    <circle cx="20" cy="20" r="17" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
    <path
      d="M20 6L24.5 17.5L35 20L24.5 22.5L20 34L15.5 22.5L5 20L15.5 17.5L20 6Z"
      fill="currentColor"
      fillOpacity="0.94"
    />
    <circle cx="20" cy="20" r="3" fill="#0B0E14" />
  </svg>
);

const PORTAL_MODES: Array<{
  id: 'login' | 'register' | 'admin' | 'reset';
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'login', label: 'Email Sign In', icon: <GraduationCap className="w-3.5 h-3.5" /> },
  { id: 'register', label: 'Register', icon: <UserCheck className="w-3.5 h-3.5" /> },
  { id: 'admin', label: 'Admin', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  { id: 'reset', label: 'Recovery', icon: <KeyRound className="w-3.5 h-3.5" /> },
];

export const LoginView: React.FC<LoginViewProps> = ({
  onGoogleLogin,
  onEmailLogin,
  onEmailRegister,
  onPasswordReset,
  onDemoLogin,
  authLoading,
  authError,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [otherOptionsOpen, setOtherOptionsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'reset' | 'admin'>('login');
  const [institutionFilter, setInstitutionFilter] = useState<'ALL' | 'IPTA' | 'Politeknik'>('ALL');
  const [selectedIptaCode, setSelectedIptaCode] = useState(MALAYSIAN_IPTA_UNIVERSITIES[0].code);
  const [course, setCourse] = useState(MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0]);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formValidationError, setFormValidationError] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState<boolean>(cachedLoginVideoAvailable === true);

  useEffect(() => {
    if (prefersReducedMotion) return;
    if (cachedLoginVideoAvailable !== null) {
      setVideoReady(cachedLoginVideoAvailable);
      return;
    }
    let cancelled = false;
    fetch(LOGIN_VIDEO_SRC, { method: 'HEAD' })
      .then((res) => {
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        const available = res.ok && contentType.startsWith('video/');
        cachedLoginVideoAvailable = available;
        if (!cancelled) {
          setVideoReady(available);
        }
      })
      .catch(() => {
        cachedLoginVideoAvailable = false;
        if (!cancelled) {
          setVideoReady(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [prefersReducedMotion]);

  const filteredInstitutions =
    institutionFilter === 'ALL'
      ? MALAYSIAN_IPTA_UNIVERSITIES
      : MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === institutionFilter);

  const activeIpta =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.code === selectedIptaCode) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const handleSelectFilter = (nextFilter: 'ALL' | 'IPTA' | 'Politeknik') => {
    aeroAudio.playUiSound('tab');
    setInstitutionFilter(nextFilter);
    const list =
      nextFilter === 'ALL'
        ? MALAYSIAN_IPTA_UNIVERSITIES
        : MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === nextFilter);
    if (!list.some((u) => u.code === selectedIptaCode) && list.length > 0) {
      setSelectedIptaCode(list[0].code);
      setCourse(list[0].courses[0]);
    }
  };

  const handleSelectIpta = (code: string) => {
    setSelectedIptaCode(code);
    const uni = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.code === code);
    if (uni && uni.courses.length > 0) {
      setCourse(uni.courses[0]);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = resetEmail.trim();
    if (!targetEmail) {
      setResetError('Please enter your registered email address.');
      return;
    }
    setResetLoading(true);
    setResetError(null);
    setResetMessage(null);
    try {
      await onPasswordReset(targetEmail);
      aeroAudio.playUiSound('success');
      setResetMessage(
        `Password reset email sent to ${targetEmail}. Check your inbox and spam folder. (Accounts created solely with Google Sign-In use Google Account Recovery.)`
      );
    } catch (err) {
      aeroAudio.playUiSound('error');
      setResetError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleEmailSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormValidationError('Please enter a valid email address.');
      aeroAudio.playUiSound('error');
      return;
    }
    if (!password) {
      setFormValidationError('Please enter your password.');
      aeroAudio.playUiSound('error');
      return;
    }
    setFormValidationError(null);
    aeroAudio.playUiSound('confirm');
    await onEmailLogin(trimmedEmail, password, {
      university: activeIpta.name,
      course,
      studentId: studentId.trim(),
      fullName: fullName.trim(),
    });
  };

  const handleEmailRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const check = validateOnboardingInput({
      university: activeIpta.name,
      course,
      studentId,
      fullName,
    });
    if (!check.valid) {
      setFormValidationError(
        check.errors.fullName ||
          check.errors.studentId ||
          check.errors.university ||
          check.errors.course ||
          'Please verify your full name, Matric / Student ID, and campus details.'
      );
      aeroAudio.playUiSound('error');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormValidationError('Please enter a valid email address.');
      aeroAudio.playUiSound('error');
      return;
    }
    if (password.length < 6) {
      setFormValidationError('Password must be at least 6 characters long.');
      aeroAudio.playUiSound('error');
      return;
    }
    if (password !== confirmPassword) {
      setFormValidationError('Passwords do not match. Please re-enter to confirm.');
      aeroAudio.playUiSound('error');
      return;
    }
    setFormValidationError(null);
    aeroAudio.playUiSound('confirm');
    await onEmailRegister({
      email: trimmedEmail,
      password,
      onboarding: {
        university: check.sanitized.university,
        course: check.sanitized.course,
        studentId: check.sanitized.studentId,
        fullName: check.sanitized.fullName,
      },
    });
  };

  const handleTriggerGoogleAuth = async (preferRedirect = false) => {
    if (activeTab === 'register' || studentId.trim().length > 0) {
      const check = validateOnboardingInput({
        university: activeIpta.name,
        course,
        studentId,
        fullName: fullName.trim() || 'Google Account Name',
      });
      if (activeTab === 'register' && (!fullName.trim() || !check.valid)) {
        setFormValidationError(
          !fullName.trim()
            ? 'Please enter your full name or switch to Sign In to use your Google profile name.'
            : check.errors.studentId ||
                check.errors.fullName ||
                check.errors.university ||
                check.errors.course ||
                'Please verify your onboarding details.'
        );
        aeroAudio.playUiSound('error');
        return;
      }
      if (studentId.trim().length > 0 && check.errors.studentId) {
        setFormValidationError(check.errors.studentId);
        aeroAudio.playUiSound('error');
        return;
      }
    }

    setFormValidationError(null);
    aeroAudio.playUiSound('confirm');
    await onGoogleLogin(
      {
        university: activeIpta.name,
        course,
        studentId: studentId.trim(),
        fullName: fullName.trim(),
      },
      { preferRedirect }
    );
  };

  const displayedError = formValidationError || authError;

  const googleButtonLabel =
    activeTab === 'admin' && otherOptionsOpen
      ? authLoading
        ? 'Verifying Admin Access...'
        : 'Sign In as Admin with Google'
      : authLoading
        ? 'Connecting to Firebase Auth...'
        : 'Continue with Google';

  return (
    <div className="relative min-h-screen bg-[#090C12] text-white flex flex-col overflow-x-hidden">
      {/* Full-Bleed Cinematic Aviation Video & Static Poster Fallback */}
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
        {!prefersReducedMotion && videoReady ? (
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={LOGIN_FALLBACK_PHOTO}
            onError={() => {
              cachedLoginVideoAvailable = false;
              setVideoReady(false);
            }}
            className="w-full h-full object-cover object-center scale-[1.02] brightness-[0.68] contrast-[1.06]"
          >
            <source
              src={LOGIN_VIDEO_SRC}
              type="video/mp4"
              onError={() => {
                cachedLoginVideoAvailable = false;
                setVideoReady(false);
              }}
            />
          </video>
        ) : (
          <img
            src={LOGIN_FALLBACK_PHOTO}
            alt=""
            className="w-full h-full object-cover object-center scale-[1.02] brightness-[0.62] contrast-[1.06]"
          />
        )}

        {/* Warm horizon + obsidian vignette scrim for effortless readability */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.12),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(6,182,212,0.16),transparent_55%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090C12]/72 via-[#0B0F17]/58 to-[#090C12]/90" />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-[#0B0E14] flex items-center justify-center shadow-[0_8px_24px_-4px_rgba(245,158,11,0.45)] shrink-0">
              <AeroCrestMark />
            </div>
            <div>
              <div className="font-display font-bold text-lg tracking-tight text-white leading-none">
                AEROLEARN
              </div>
              <div className="text-[11px] text-stone-300/85 mt-0.5">
                Aviation Learning Platform
              </div>
            </div>
          </div>

          <PWAInstallButton variant="header" />
        </div>
      </header>

      {/* Clean Centered Welcome & Sign-In Gate */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col items-center justify-center">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: AERO_MOTION.easings.settle }}
          className="w-full max-w-[448px] space-y-6"
        >
          {/* Minimal Identity & Welcome Message */}
          <div className="text-center space-y-2.5 px-2">
            <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-white">
              AeroLearn Academy
            </h1>
            <p className="text-sm sm:text-[15px] text-stone-200/90 leading-relaxed max-w-md mx-auto">
              Step onto the flight deck. Sign in to resume your aviation engineering modules, 3D hangar exploration, and progress tracking.
            </p>
          </div>

          {/* Primary Frosted Obsidian Access Card */}
          <div className="rounded-[24px] p-1 bg-gradient-to-b from-white/22 via-white/10 to-amber-400/20 shadow-[0_28px_72px_-16px_rgba(0,0,0,0.85)]">
            <div className="rounded-[21px] bg-[#111622]/92 backdrop-blur-md border border-white/10 p-5 sm:p-6 space-y-4">
              {displayedError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-red-950/75 border border-red-400/45 text-xs text-red-200 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                  <span className="leading-relaxed">{displayedError}</span>
                </div>
              )}

              {/* Primary Google Sign-In Action */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleTriggerGoogleAuth(false)}
                  className="group relative w-full min-h-[54px] p-1.5 pr-3.5 rounded-full bg-white hover:bg-stone-100 text-slate-900 border border-white/80 shadow-[0_12px_32px_-8px_rgba(255,255,255,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] flex items-center justify-between gap-3 aero-transition aero-focus-ring cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  <span className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center shrink-0">
                    {authLoading ? (
                      <span className="w-4 h-4 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
                    ) : (
                      <GoogleMark className="w-5 h-5" />
                    )}
                  </span>
                  <span className="font-display font-bold text-sm sm:text-[15px] tracking-[-0.01em] truncate">
                    {googleButtonLabel}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-slate-900/10 flex items-center justify-center shrink-0">
                    <ArrowRight className="w-4 h-4 text-slate-900 group-hover:translate-x-0.5 aero-transition" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleTriggerGoogleAuth(true)}
                  disabled={authLoading}
                  className="w-full py-1.5 text-[11px] font-medium text-stone-300 hover:text-amber-300 inline-flex items-center justify-center gap-1.5 aero-transition cursor-pointer disabled:opacity-50"
                >
                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                  <span>Popup blocked or on mobile? Sign in with Redirect</span>
                </button>
              </div>

              {/* Expandable "Other Sign-in Options" Disclosure */}
              <div className="pt-2 border-t border-white/10">
                <button
                  type="button"
                  aria-expanded={otherOptionsOpen}
                  onClick={() => {
                    aeroAudio.playUiSound('tab');
                    setOtherOptionsOpen((prev) => !prev);
                  }}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-stone-200 flex items-center justify-between gap-2 aero-transition aero-focus-ring cursor-pointer"
                >
                  <span>Other Sign-in Options</span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-300 aero-transition ${
                      otherOptionsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {otherOptionsOpen && (
                    <motion.div
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: AERO_MOTION.easings.settle }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 space-y-4">
                        {/* Mode Switcher */}
                        <div
                          role="tablist"
                          aria-label="Other sign-in methods"
                          className="flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-white/10 overflow-x-auto aero-scroll-strip"
                        >
                          {PORTAL_MODES.map((mode) => {
                            const active = activeTab === mode.id;
                            return (
                              <button
                                key={mode.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => {
                                  aeroAudio.playUiSound('tab');
                                  setActiveTab(mode.id);
                                  setFormValidationError(null);
                                  setResetError(null);
                                  setResetMessage(null);
                                }}
                                className={`flex-1 min-w-[78px] min-h-8 px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 aero-transition cursor-pointer ${
                                  active
                                    ? 'bg-amber-400 text-stone-950'
                                    : 'text-stone-300 hover:text-white hover:bg-white/5'
                                }`}
                              >
                                <span className="shrink-0">{mode.icon}</span>
                                <span>{mode.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {activeTab === 'reset' ? (
                          <form onSubmit={handleResetSubmit} className="space-y-3">
                            <AeroInput
                              type="email"
                              required
                              autoComplete="email"
                              label="Registered Email Address"
                              leftIcon={<Mail className="w-4 h-4" />}
                              value={resetEmail}
                              onChange={(e) => setResetEmail(e.target.value)}
                              placeholder="student@siswa.uthm.edu.my"
                            />
                            <button
                              type="submit"
                              disabled={resetLoading}
                              className="w-full min-h-[44px] px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-semibold text-xs inline-flex items-center justify-center gap-2 aero-transition cursor-pointer disabled:opacity-60"
                            >
                              <KeyRound className="w-4 h-4 shrink-0" />
                              <span>
                                {resetLoading ? 'Sending Reset Email...' : 'Send Password Reset Email'}
                              </span>
                            </button>
                            {resetError && (
                              <div
                                role="alert"
                                className="p-3 rounded-xl bg-red-950/75 border border-red-400/45 text-xs text-red-200 flex items-start gap-2"
                              >
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{resetError}</span>
                              </div>
                            )}
                            {resetMessage && (
                              <AeroPanel variant="subtle" padding="compact" className="rounded-xl">
                                <div className="flex items-start gap-2 text-xs text-[var(--aero-text-secondary)]">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                  <span>{resetMessage}</span>
                                </div>
                              </AeroPanel>
                            )}
                          </form>
                        ) : (
                          <div className="space-y-3">
                            {/* Compact Campus & Programme Selector */}
                            <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-200">
                                  <Building2 className="w-3.5 h-3.5 text-amber-300" />
                                  Campus &amp; Programme
                                </span>
                                <div
                                  role="group"
                                  aria-label="Filter institution category"
                                  className="inline-flex items-center gap-0.5 bg-black/35 border border-white/10 p-0.5 rounded-full"
                                >
                                  {(['ALL', 'IPTA', 'Politeknik'] as const).map((grp) => (
                                    <button
                                      key={grp}
                                      type="button"
                                      onClick={() => handleSelectFilter(grp)}
                                      className={`px-2 py-0.5 text-[10px] font-semibold rounded-full aero-transition cursor-pointer ${
                                        institutionFilter === grp
                                          ? 'bg-amber-400 text-stone-950'
                                          : 'text-stone-300 hover:text-white'
                                      }`}
                                    >
                                      {grp === 'ALL' ? 'All' : grp}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <select
                                id="login-institution-select"
                                aria-label="Institution"
                                value={selectedIptaCode}
                                onChange={(e) => handleSelectIpta(e.target.value)}
                                className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#0D121C] border border-white/15 text-xs text-white cursor-pointer"
                              >
                                {filteredInstitutions.map((uni) => (
                                  <option key={uni.code} value={uni.code}>
                                    [{uni.institutionType}] {uni.name} ({uni.campus})
                                  </option>
                                ))}
                              </select>

                              <select
                                id="login-course-select"
                                aria-label="Course Programme"
                                value={course}
                                onChange={(e) => setCourse(e.target.value)}
                                className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#0D121C] border border-white/15 text-xs text-white cursor-pointer"
                              >
                                {activeIpta.courses.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {activeTab === 'register' ? (
                              <form onSubmit={handleEmailRegisterSubmit} className="space-y-2.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <AeroInput
                                    type="text"
                                    required
                                    label="Full Name"
                                    leftIcon={<User className="w-3.5 h-3.5" />}
                                    maxLength={120}
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="Your full name"
                                  />
                                  <AeroInput
                                    type="text"
                                    required
                                    label="Matric / Student ID"
                                    leftIcon={<Hash className="w-3.5 h-3.5" />}
                                    maxLength={40}
                                    value={studentId}
                                    onChange={(e) => setStudentId(e.target.value)}
                                    placeholder="e.g. CD240108"
                                    className="font-mono-num"
                                  />
                                </div>

                                <AeroInput
                                  type="email"
                                  required
                                  autoComplete="email"
                                  label="Email Address"
                                  leftIcon={<Mail className="w-3.5 h-3.5" />}
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  placeholder="student@siswa.uthm.edu.my"
                                />

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <AeroInput
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    minLength={6}
                                    autoComplete="new-password"
                                    label="Password"
                                    leftIcon={<Lock className="w-3.5 h-3.5" />}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Min. 6 chars"
                                  />
                                  <AeroInput
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    minLength={6}
                                    autoComplete="new-password"
                                    label="Confirm Password"
                                    leftIcon={<Lock className="w-3.5 h-3.5" />}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Re-enter password"
                                  />
                                </div>

                                <div className="flex items-center justify-between text-[11px]">
                                  <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="inline-flex items-center gap-1 text-stone-300 hover:text-white cursor-pointer"
                                  >
                                    {showPassword ? (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Eye className="w-3.5 h-3.5" />
                                    )}
                                    <span>{showPassword ? 'Hide passwords' : 'Show passwords'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveTab('login');
                                      setFormValidationError(null);
                                    }}
                                    className="text-amber-300 hover:underline font-medium cursor-pointer"
                                  >
                                    Already registered? Sign In
                                  </button>
                                </div>

                                <button
                                  type="submit"
                                  disabled={authLoading}
                                  className="w-full min-h-[44px] px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-display font-semibold text-xs inline-flex items-center justify-center gap-2 aero-transition cursor-pointer disabled:opacity-60"
                                >
                                  <UserPlus className="w-4 h-4 shrink-0" />
                                  <span>
                                    {authLoading
                                      ? 'Creating Account...'
                                      : `Create Student Account · ${activeIpta.code}`}
                                  </span>
                                </button>
                              </form>
                            ) : (
                              <>
                                {activeTab === 'admin' && (
                                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-100 leading-relaxed">
                                    Super Admin &amp; Institution Admin access requires verified Firebase Email or Google Auth paired with server-side RBAC.
                                  </div>
                                )}

                                <form onSubmit={handleEmailSignInSubmit} className="space-y-2.5">
                                  <AeroInput
                                    type="email"
                                    required
                                    autoComplete="email"
                                    label="Email Address"
                                    leftIcon={<Mail className="w-3.5 h-3.5" />}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="student@siswa.uthm.edu.my"
                                  />
                                  <AeroInput
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    autoComplete="current-password"
                                    label="Password"
                                    leftIcon={<Lock className="w-3.5 h-3.5" />}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                  />

                                  <div className="flex items-center justify-between text-[11px]">
                                    <button
                                      type="button"
                                      onClick={() => setShowPassword((prev) => !prev)}
                                      className="inline-flex items-center gap-1 text-stone-300 hover:text-white cursor-pointer"
                                    >
                                      {showPassword ? (
                                        <EyeOff className="w-3.5 h-3.5" />
                                      ) : (
                                        <Eye className="w-3.5 h-3.5" />
                                      )}
                                      <span>{showPassword ? 'Hide' : 'Show'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setResetEmail(email.trim());
                                        setActiveTab('reset');
                                        setFormValidationError(null);
                                      }}
                                      className="text-amber-300 hover:underline font-medium cursor-pointer"
                                    >
                                      Forgot password?
                                    </button>
                                  </div>

                                  <button
                                    type="submit"
                                    disabled={authLoading}
                                    className="w-full min-h-[44px] px-4 py-2 rounded-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-semibold text-xs inline-flex items-center justify-center gap-2 aero-transition cursor-pointer disabled:opacity-60"
                                  >
                                    <Mail className="w-4 h-4 shrink-0" />
                                    <span>
                                      {authLoading
                                        ? 'Signing In...'
                                        : activeTab === 'admin'
                                          ? 'Sign In as Admin with Email'
                                          : 'Sign In with Email'}
                                    </span>
                                  </button>
                                </form>

                                {activeTab !== 'admin' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      aeroAudio.playUiSound('click');
                                      onDemoLogin(
                                        'student',
                                        fullName,
                                        studentId,
                                        course,
                                        activeIpta.name
                                      );
                                    }}
                                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/12 text-xs font-semibold text-stone-200 flex items-center justify-between gap-2 aero-transition cursor-pointer"
                                  >
                                    <span className="inline-flex items-center gap-2 truncate">
                                      <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                      <span className="truncate">
                                        Student Demo Preview ({activeIpta.code})
                                      </span>
                                    </span>
                                    <ArrowRight className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-stone-400/90">
            Educational Simulator · Public-domain aviation footage (U.S. Air Force)
          </p>
        </motion.div>
      </main>
    </div>
  );
};
