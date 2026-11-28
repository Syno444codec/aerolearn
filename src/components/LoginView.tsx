import React, { useState } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  ArrowRight,
  KeyRound,
  UserCheck,
  AlertCircle,
  Building2,
} from 'lucide-react';
import { HANGAR_HERO_IMG, MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import { UserRole } from '../types/aerolearn';
import { PWAInstallButton } from './PWAControls';

export interface LoginOnboardingSelection {
  university: string;
  course: string;
  studentId: string;
  fullName: string;
}

interface LoginViewProps {
  onGoogleLogin: (onboarding: LoginOnboardingSelection) => Promise<void>;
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

export const LoginView: React.FC<LoginViewProps> = ({
  onGoogleLogin,
  onDemoLogin,
  authLoading,
  authError,
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'reset'>('login');
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [institutionFilter, setInstitutionFilter] = useState<'ALL' | 'IPTA' | 'Politeknik'>('ALL');
  const [selectedIptaCode, setSelectedIptaCode] = useState(MALAYSIAN_IPTA_UNIVERSITIES[0].code);
  const [course, setCourse] = useState(MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0]);
  const [fullName, setFullName] = useState('Aiman Hakimi');
  const [studentId, setStudentId] = useState('CD240108');
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const filteredInstitutions =
    institutionFilter === 'ALL'
      ? MALAYSIAN_IPTA_UNIVERSITIES
      : MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === institutionFilter);

  const activeIpta =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.code === selectedIptaCode) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const handleSelectFilter = (nextFilter: 'ALL' | 'IPTA' | 'Politeknik') => {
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

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetMessage(
      'Google Sign-In manages account credentials directly. Use Google account recovery if you need to reset your password.'
    );
  };

  return (
    <div className="min-h-screen bg-[#0B192C] text-white grid grid-cols-1 lg:grid-cols-12">
      {/* Left Hero Column */}
      <div className="lg:col-span-7 relative flex flex-col justify-between p-8 lg:p-14 overflow-hidden">
        <img
          src={HANGAR_HERO_IMG}
          alt="Aircraft maintenance hangar with turbofan engine on inspection stand"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B192C] via-[#0B192C]/75 to-[#0B192C]/50" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500 flex items-center justify-center font-display font-bold text-slate-950 text-lg">
            AE
          </div>
          <div>
            <div className="font-display font-bold text-xl tracking-tight">AEROLEARN</div>
            <div className="text-xs text-sky-300">Aircraft Engineering Academy</div>
          </div>
        </div>

        <div className="relative z-10 max-w-2xl my-12">
          <p className="text-xs font-medium text-amber-400 tracking-wide uppercase mb-3">
            Learn. Explore. Inspect. Engineer.
          </p>
          <h1 className="font-display text-4xl lg:text-5xl font-bold leading-tight text-balance">
            Master Aircraft Powerplants, Structures &amp; Maintenance Diagnostics
          </h1>
          <p className="text-slate-300 text-base mt-4 leading-relaxed">
            Built for Malaysian IPTA &amp; Politeknik Aeronautical and Aircraft Maintenance students (UTHM, UTM, UPM, USM, IIUM, UiTM, UniMAP, Politeknik Banting Selangor &amp; Polytechnic campuses) with interactive 3D engines, calculation labs, borescope inspections, and peer study connections.
          </p>

          <div className="grid grid-cols-3 gap-6 mt-10 pt-8 border-t border-white/15">
            <div>
              <div className="text-2xl font-display font-semibold tabular-nums">8 Engines</div>
              <div className="text-xs text-slate-400 mt-1">Interactive 3D Cutaway &amp; Exploded</div>
            </div>
            <div>
              <div className="text-2xl font-display font-semibold tabular-nums">12 Campuses</div>
              <div className="text-xs text-slate-400 mt-1">IPTA &amp; Politeknik Cohorts</div>
            </div>
            <div>
              <div className="text-2xl font-display font-semibold tabular-nums">AI Tutor</div>
              <div className="text-xs text-slate-400 mt-1">Weakness &amp; Remedial Engine</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          Educational Simulator · Not a substitute for approved Aircraft Maintenance Manuals (AMM)
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="lg:col-span-5 bg-white text-slate-900 flex items-center justify-center p-6 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-display font-semibold text-slate-900">
                IPTA &amp; Politeknik Portal Access
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Select your Malaysian IPTA or Politeknik and aerospace course to connect with coursemates, then sign in with Google or try Demo Mode.
              </p>
            </div>
            <div className="shrink-0 pt-0.5">
              <PWAInstallButton variant="header" />
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              onClick={() => setActiveTab('login')}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                activeTab === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Campus Sign In
            </button>
            <button
              onClick={() => setActiveTab('register')}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                activeTab === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Student Details
            </button>
            <button
              onClick={() => setActiveTab('reset')}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                activeTab === 'reset' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Recovery
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {activeTab === 'reset' ? (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  University / Academy Email Address
                </label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="student@siswa.uthm.edu.my"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-[#0B192C] text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                Check Recovery Instructions
              </button>
              {resetMessage && (
                <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  {resetMessage}
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-4">
              {/* Malaysian IPTA & Politeknik Selection */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <Building2 className="w-3.5 h-3.5 text-sky-600" />
                    IPTA / Politeknik &amp; Course
                  </div>
                  <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-md">
                    {(['ALL', 'IPTA', 'Politeknik'] as const).map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => handleSelectFilter(grp)}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                          institutionFilter === grp
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {grp === 'ALL' ? 'All' : grp}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Institution (IPTA / Politeknik Malaysia)
                  </label>
                  <select
                    value={selectedIptaCode}
                    onChange={(e) => handleSelectIpta(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-900"
                  >
                    {filteredInstitutions.map((uni) => (
                      <option key={uni.code} value={uni.code}>
                        [{uni.institutionType}] {uni.name} ({uni.campus})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Enrolled Aerospace / Maintenance Programme
                  </label>
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-900"
                  >
                    {activeIpta.courses.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeTab === 'register' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Matric / Student ID
                    </label>
                    <input
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
                    />
                  </div>
                </div>
              )}

              {/* Primary Real Firebase Google Auth */}
              <button
                onClick={() =>
                  onGoogleLogin({
                    university: activeIpta.name,
                    course,
                    studentId,
                    fullName,
                  })
                }
                disabled={authLoading}
                className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {authLoading
                  ? 'Connecting to Firebase Auth...'
                  : `Continue with Google (${activeIpta.code})`}
              </button>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-slate-200" />
                <span className="px-3 text-xs text-slate-400">or explore Sample Demo Mode</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-2">
                  Select Sample Role (Clearly Labelled Local Demo Data)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['student', 'lecturer', 'admin'] as UserRole[]).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRole(role)}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium capitalize transition-colors cursor-pointer ${
                        selectedRole === role
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onDemoLogin(selectedRole, fullName, studentId, course, activeIpta.name)
                }
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {selectedRole === 'student' ? (
                  <GraduationCap className="w-4 h-4" />
                ) : (
                  <UserCheck className="w-4 h-4" />
                )}
                Enter Sample {selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} Workspace ({activeIpta.code})
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
