'use client';

import React from 'react';
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Calendar,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useStudentProfile } from '@/hooks';
import type { StudentProfile } from '@/services/api/student/student.types';

/**
 * F2.3 — Applicant status page
 * Applicants do NOT get portal/LMS access.
 * They see a minimal status page showing application status and assessment details.
 */

const STATUS_STEPS = [
  { key: 'APPLIED', label: 'Application Submitted', icon: FileText },
  { key: 'ASSESSMENT_SCHEDULED', label: 'Assessment Scheduled', icon: Calendar },
  { key: 'ASSESSED', label: 'Assessment Completed', icon: CheckCircle },
  { key: 'OFFER', label: 'Offer Extended', icon: ArrowRight },
  { key: 'ENROLLED', label: 'Enrolled', icon: BookOpen },
  { key: 'ACTIVE', label: 'Active Student', icon: CheckCircle },
];

function getStepIndex(status: string | null): number {
  if (!status) return 0;
  const idx = STATUS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

function getStatusInfo(status: string | null) {
  switch (status) {
    case 'APPLIED':
      return {
        title: 'Application Received',
        description:
          'Thank you for applying! Your application has been received and is being reviewed.',
        color: 'blue',
      };
    case 'ASSESSMENT_SCHEDULED':
      return {
        title: 'Assessment Scheduled',
        description:
          'Your assessment has been scheduled. Please check your email for details on date, time, and joining instructions.',
        color: 'amber',
      };
    case 'ASSESSED':
      return {
        title: 'Assessment Completed',
        description:
          'Your assessment has been completed. We are reviewing your results and will notify you soon.',
        color: 'purple',
      };
    case 'OFFER':
      return {
        title: 'Offer Extended',
        description:
          'Congratulations! You have been offered a place. Please complete your payment to secure your spot.',
        color: 'emerald',
      };
    case 'ENROLLED':
      return {
        title: 'Enrolled',
        description:
          'You are enrolled! Please complete your onboarding to gain full portal access.',
        color: 'emerald',
      };
    case 'ACTIVE':
      return {
        title: 'Active Student',
        description:
          'Welcome to CeTech Academy! You have full access to the learning portal.',
        color: 'emerald',
      };
    case 'REJECTED':
      return {
        title: 'Application Not Successful',
        description:
          "We appreciate your interest. Unfortunately, your application was not successful this time. You may reapply for the next cohort.",
        color: 'red',
      };
    case 'WAITLIST':
      return {
        title: 'On Waitlist',
        description:
          'You have been placed on our waitlist. We will notify you if a spot becomes available.',
        color: 'amber',
      };
    default:
      return {
        title: 'Application Under Review',
        description: 'Your application is being reviewed. We will update you shortly.',
        color: 'slate',
      };
  }
}

const colorMap: Record<string, { bg: string; border: string; text: string; ring: string }> = {
  blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400', ring: 'ring-blue-500/30' },
  amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400', ring: 'ring-amber-500/30' },
  purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-400', ring: 'ring-purple-500/30' },
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', ring: 'ring-emerald-500/30' },
  red: { bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-400', ring: 'ring-red-500/30' },
  slate: { bg: 'bg-slate-500/10', border: 'border-slate-500/20', text: 'text-slate-400', ring: 'ring-slate-500/30' },
};

export default function ApplicationStatusPage() {
  const { user, isSignedIn } = useUser();
  const { data: profile, isLoading } = useStudentProfile(!!isSignedIn);
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-950 flex items-center justify-center">
        <div className="animate-pulse text-sm font-bold uppercase tracking-widest text-slate-400">
          Loading your application status…
        </div>
      </div>
    );
  }

  // Active students should go to the portal
  if (profile?.applicationStatus === 'ACTIVE') {
    router.replace('/portal');
    return null;
  }

  const currentStep = getStepIndex(profile?.applicationStatus ?? null);
  const statusInfo = getStatusInfo(profile?.applicationStatus ?? null);
  const colors = colorMap[statusInfo.color] || colorMap.slate;

  return (
    <div className="min-h-screen bg-brand-950 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white mb-2">Application Status</h1>
          <p className="text-slate-400">
            Track your application progress at CeTech Academy
          </p>
        </div>

        {/* Status Card */}
        <div className={`surface-panel rounded-2xl p-8 border ${colors.border}`}>
          <div className="flex items-center gap-4 mb-6">
            <div className={`w-14 h-14 rounded-full ${colors.bg} flex items-center justify-center ring-4 ${colors.ring}`}>
              {React.createElement(
                STATUS_STEPS[currentStep]?.icon || AlertCircle,
                { className: `w-7 h-7 ${colors.text}` }
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{statusInfo.title}</h2>
              <p className="text-sm text-slate-400">{statusInfo.description}</p>
            </div>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="surface-panel rounded-2xl p-8">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">
            Application Progress
          </h3>
          <div className="space-y-0">
            {STATUS_STEPS.map((step, idx) => {
              const isCompleted = idx < currentStep;
              const isCurrent = idx === currentStep;
              const isFuture = idx > currentStep;
              const StepIcon = step.icon;

              return (
                <div key={step.key} className="flex gap-4">
                  {/* Vertical line */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                        isCompleted
                          ? 'bg-emerald-500/20 border-emerald-500'
                          : isCurrent
                          ? `${colors.bg} ${colors.border} ring-2 ${colors.ring}`
                          : 'bg-slate-800/50 border-slate-700'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <StepIcon
                          className={`w-4 h-4 ${
                            isCurrent ? colors.text : 'text-slate-600'
                          }`}
                        />
                      )}
                    </div>
                    {idx < STATUS_STEPS.length - 1 && (
                      <div
                        className={`w-0.5 h-8 ${
                          isCompleted ? 'bg-emerald-500/30' : 'bg-slate-800'
                        }`}
                      />
                    )}
                  </div>

                  {/* Label */}
                  <div className="pb-8">
                    <p
                      className={`text-sm font-semibold ${
                        isCompleted
                          ? 'text-emerald-400'
                          : isCurrent
                          ? 'text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      {step.label}
                    </p>
                    {isCurrent && (
                      <p className="text-xs text-slate-400 mt-1">Current step</p>
                    )}
                    {isCompleted && (
                      <p className="text-xs text-emerald-500/60 mt-1">Completed</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Help */}
        <div className="text-center">
          <p className="text-xs text-slate-500">
            Questions? Contact us at{' '}
            <a href="mailto:info@cetechacademy.com" className="text-brand-400 hover:underline">
              info@cetechacademy.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
