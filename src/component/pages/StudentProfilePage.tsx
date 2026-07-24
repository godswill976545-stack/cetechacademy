'use client';

import React, { useState } from 'react';
import {
  User,
  CreditCard,
  BookOpen,
  Mail,
  Phone,
  MapPin,
  Edit3,
  Save,
  X,
  Shield,
  Calendar,
  GraduationCap,
} from 'lucide-react';
import Image from 'next/image';
import { useUser } from '@clerk/nextjs';
import { useStudentProfile, useUpdateStudentProfile } from '@/hooks';
import type { StudentProfile } from '@/services/api/student/student.types';

/**
 * F3 — Student Portal: Profile & Identity
 * F3.1 Profile: personal info, photo, contact, emergency contact, track(s), cohort, level
 * F3.2 Student ID: CET-<YY><COHORT>-<TRACK>-<SEQ>
 * F3.3 Digital ID card view
 * F3.4 Students can edit limited fields
 */
export default function StudentProfilePage() {
  const { user } = useUser();
  const { data: profile, isLoading } = useStudentProfile(!!user);
  const updateProfile = useUpdateStudentProfile();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleEdit = () => {
    if (!profile) return;
    setFullName(profile.fullName);
    setEditing(true);
    setFeedback(null);
  };

  const handleCancel = () => {
    setEditing(false);
    setFeedback(null);
  };

  const handleSave = async () => {
    if (!fullName.trim()) return;
    try {
      await updateProfile.mutateAsync({ full_name: fullName.trim() });
      setEditing(false);
      setFeedback({ type: 'success', message: 'Profile updated successfully' });
    } catch {
      setFeedback({ type: 'error', message: 'Failed to update profile' });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-sm font-bold uppercase tracking-widest text-slate-400">
          Loading profile…
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-20 text-slate-400">
        <p>Unable to load profile data.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Student ID Card — F3.3 */}
      <div className="surface-panel rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-brand-600/30 to-accent-500/20 p-8">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Avatar */}
            <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-brand-400/30 bg-brand-900/50">
              {profile.avatarUrl || user?.imageUrl ? (
                <Image
                  src={profile.avatarUrl || user?.imageUrl || ''}
                  alt={profile.fullName}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <User className="w-10 h-10 text-brand-400" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="text-center sm:text-left flex-1">
              <h2 className="text-2xl font-bold text-white mb-1">{profile.fullName}</h2>
              <p className="text-sm text-slate-400 mb-3">{profile.email}</p>

              {profile.studentCode && (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-950/60 border border-brand-500/20 rounded-full">
                  <CreditCard className="w-4 h-4 text-accent-400" />
                  <span className="text-sm font-bold font-mono tracking-wider text-accent-400">
                    {profile.studentCode}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Profile Details — F3.1 */}
      <div className="surface-panel rounded-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-white">Personal Information</h3>
          {!editing ? (
            <button onClick={handleEdit} className="duo-btn duo-btn-ghost duo-btn-sm">
              <Edit3 className="w-4 h-4 mr-1" />
              Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button onClick={handleCancel} className="duo-btn duo-btn-ghost duo-btn-sm">
                <X className="w-4 h-4 mr-1" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={updateProfile.isPending}
                className="duo-btn duo-btn-primary duo-btn-sm"
              >
                <Save className="w-4 h-4 mr-1" />
                {updateProfile.isPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
              Full Name
            </label>
            {editing ? (
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field w-full rounded-xl px-4 py-3 text-sm"
              />
            ) : (
              <p className="text-sm text-slate-200 py-3">{profile.fullName}</p>
            )}
          </div>

          {/* Email (read-only) */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
              <Mail className="w-3 h-3 inline mr-1" />
              Email
            </label>
            <p className="text-sm text-slate-200 py-3">{profile.email}</p>
          </div>

          {/* Track */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
              <BookOpen className="w-3 h-3 inline mr-1" />
              Track
            </label>
            <p className="text-sm text-slate-200 py-3">{profile.trackName || '—'}</p>
          </div>

          {/* Level */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
              <GraduationCap className="w-3 h-3 inline mr-1" />
              Level
            </label>
            <p className="text-sm text-slate-200 py-3 capitalize">{profile.declaredLevel || '—'}</p>
          </div>

          {/* Cohort */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
              <Calendar className="w-3 h-3 inline mr-1" />
              Cohort
            </label>
            <p className="text-sm text-slate-200 py-3">{profile.cohortName || '—'}</p>
          </div>

          {/* Role */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
              <Shield className="w-3 h-3 inline mr-1" />
              Role
            </label>
            <p className="text-sm text-slate-200 py-3">{profile.role}</p>
          </div>

          {/* Student ID */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
              <CreditCard className="w-3 h-3 inline mr-1" />
              Student ID
            </label>
            <p className="text-sm text-slate-200 py-3 font-mono">{profile.studentCode || '—'}</p>
          </div>

          {/* Application Status */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
              Application Status
            </label>
            <p className="text-sm text-slate-200 py-3">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                  profile.applicationStatus === 'ACTIVE'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : profile.applicationStatus === 'APPLIED'
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                }`}
              >
                {profile.applicationStatus || '—'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="surface-panel rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-white">{profile.paymentStatus === 'paid' ? '✓' : '✗'}</div>
          <div className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-bold">Payment</div>
        </div>
        <div className="surface-panel rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-white">{profile.isVerified ? '✓' : '✗'}</div>
          <div className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-bold">Verified</div>
        </div>
        <div className="surface-panel rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-white">{profile.studentCode ? '✓' : '—'}</div>
          <div className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-bold">Student ID</div>
        </div>
        <div className="surface-panel rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-white capitalize">{profile.declaredLevel || '—'}</div>
          <div className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-bold">Level</div>
        </div>
      </div>
    </div>
  );
}
