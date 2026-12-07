import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Building2, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import { validateOnboardingInput } from '../lib/onboarding';
import { AeroButton, AeroInput, AeroPanel, AeroSelect } from './ui';

export interface CampusOnboardingInitialValues {
  email: string;
  fullName: string;
  studentId: string;
  university: string;
  course: string;
  semester: string;
  photoUrl: string;
}

interface CampusOnboardingViewProps {
  initialValues: CampusOnboardingInitialValues;
  submitting: boolean;
  submitError: string | null;
  onComplete: (values: {
    fullName: string;
    studentId: string;
    university: string;
    course: string;
    semester: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const CampusOnboardingView: React.FC<CampusOnboardingViewProps> = ({
  initialValues,
  submitting,
  submitError,
  onComplete,
  onSignOut,
}) => {
  const matchedUni =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === initialValues.university) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const [university, setUniversity] = useState(matchedUni.name);
  const [course, setCourse] = useState(
    matchedUni.courses.includes(initialValues.course)
      ? initialValues.course
      : matchedUni.courses[0]
  );
  const [fullName, setFullName] = useState(initialValues.fullName);
  const [studentId, setStudentId] = useState(initialValues.studentId);
  const [semester, setSemester] = useState(initialValues.semester || 'Semester 1');
  const [validationError, setValidationError] = useState<string | null>(null);

  const selectedUniObj =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === university) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateOnboardingInput({
      fullName,
      studentId,
      university,
      course,
      semester,
    });
    if (!check.valid) {
      const firstErr =
        check.errors.fullName ||
        check.errors.studentId ||
        check.errors.university ||
        check.errors.course ||
        check.errors.semester ||
        'Please complete all required campus details.';
      setValidationError(firstErr);
      return;
    }
    setValidationError(null);
    await onComplete(check.sanitized);
  };

  return (
    <div className="min-h-screen bg-[#06101E] aero-blueprint-grid relative flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[540px] h-[360px] rounded-full bg-[#0EA5E9]/10 blur-3xl pointer-events-none"
      />
      <AeroPanel
        variant="elevated"
        padding="spacious"
        className="relative z-10 w-full max-w-lg space-y-5 shadow-[var(--aero-shadow-lg)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--aero-border)] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[var(--aero-radius-lg)] bg-[image:var(--aero-gradient-aerospace)] flex items-center justify-center font-display font-bold text-[#06101E] text-base shrink-0 shadow-[var(--aero-shadow-glow-cyan)]">
              AE
            </div>
            <div className="min-w-0">
              <h1 className="aero-section-title text-[var(--aero-text-primary)]">
                Complete Campus Registration
              </h1>
              <p className="text-xs text-[var(--aero-text-muted)] mt-0.5 truncate">
                Signed in as{' '}
                <span className="font-medium text-[var(--aero-text-primary)]">
                  {initialValues.email}
                </span>
              </p>
            </div>
          </div>
          <AeroButton
            type="button"
            variant="secondary"
            size="sm"
            disabled={submitting}
            onClick={() => void onSignOut()}
            leftIcon={<LogOut className="w-3.5 h-3.5" />}
          >
            Switch Account
          </AeroButton>
        </div>

        <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs text-[var(--aero-info-text)] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            Confirm your Malaysian IPTA or Politeknik campus, programme, full name, and official Matric / Student ID before creating your academic profile.
          </span>
        </div>

        {(validationError || submitError) && (
          <div
            role="alert"
            className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-error-soft)] border border-[var(--aero-error-border)] text-xs text-[var(--aero-error-text)] flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{validationError || submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AeroInput
              type="text"
              required
              label="Full Name"
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />

            <AeroInput
              type="text"
              required
              label="Matric / Student ID"
              maxLength={40}
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="e.g. CD240108 / 18DAM24F1001"
              className="font-mono-num"
            />
          </div>

          <AeroSelect
            label="Institution (IPTA / Politeknik Malaysia)"
            value={university}
            onChange={(e) => {
              const nextUni = e.target.value;
              setUniversity(nextUni);
              const found = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === nextUni);
              if (found && found.courses.length > 0) {
                setCourse(found.courses[0]);
              }
            }}
          >
            <optgroup label="Public Universities (IPTA)">
              {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'IPTA').map(
                (uni) => (
                  <option key={uni.code} value={uni.name}>
                    [{uni.institutionType}] {uni.name} ({uni.campus})
                  </option>
                )
              )}
            </optgroup>
            <optgroup label="Politeknik Malaysia">
              {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'Politeknik').map(
                (uni) => (
                  <option key={uni.code} value={uni.name}>
                    [{uni.institutionType}] {uni.name} ({uni.campus})
                  </option>
                )
              )}
            </optgroup>
          </AeroSelect>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <AeroSelect
                label="Enrolled Aerospace / Maintenance Programme"
                value={
                  selectedUniObj.courses.includes(course) ? course : selectedUniObj.courses[0]
                }
                onChange={(e) => setCourse(e.target.value)}
              >
                {selectedUniObj.courses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </AeroSelect>
            </div>

            <AeroSelect
              label="Semester"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              {[
                'Semester 1',
                'Semester 2',
                'Semester 3',
                'Semester 4',
                'Semester 5',
                'Semester 6',
                'Semester 7',
                'Semester 8',
              ].map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </AeroSelect>
          </div>

          <div className="pt-1 flex items-center gap-2 text-[11px] text-[var(--aero-text-muted)]">
            <Building2 className="w-3.5 h-3.5 text-[var(--aero-secondary)] shrink-0" />
            <span>Cohort peer matching uses your verified institution &amp; programme.</span>
          </div>

          <AeroButton
            type="submit"
            variant="accent"
            size="lg"
            fullWidth
            loading={submitting}
            leftIcon={<UserCheck className="w-4 h-4" />}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            {submitting ? 'Saving Profile...' : 'Save Campus Profile & Enter Academy'}
          </AeroButton>
        </form>
      </AeroPanel>
    </div>
  );
};
