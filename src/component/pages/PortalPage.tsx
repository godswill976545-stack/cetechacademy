'use client';

import React, { useEffect } from 'react';
import {
  Menu,
  Sidebar as SidebarIcon,
  User,
  BookOpen,
  CreditCard,
  GraduationCap,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUser, useClerk, SignOutButton } from '@clerk/nextjs';
import Aurora from '@/component/elements/Aurora';
import CurriculumSidebar from '@/component/blocks/CurriculumSidebar';
import StudentProfilePage from '@/component/pages/StudentProfilePage';
import BillingPage from '@/component/pages/BillingPage';
import LessonViewer from '@/component/pages/LessonViewer';
import { useMe, useStudentCurriculum, useStudentProfile } from '@/hooks';
import { useStudentStore } from '@/store/student-store';
import type { StudentPortalTab } from '@/store/student-store';

const NAV_ITEMS: { key: StudentPortalTab; label: string; icon: typeof BookOpen }[] = [
  { key: 'curriculum', label: 'Learn', icon: BookOpen },
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'billing', label: 'Billing', icon: CreditCard },
];

export default function PortalPage() {
  const router = useRouter();
  const { user, isSignedIn } = useUser();
  const { signOut } = useClerk();

  const {
    activeTab,
    sidebarOpen,
    mobileSidebarOpen,
    setActiveTab,
    setSidebarOpen,
    setMobileSidebarOpen,
  } = useStudentStore();

  // Data
  const { data: me, isLoading: meLoading, isError: meError } = useMe(!!isSignedIn);
  const paid = me?.paymentStatus === 'paid';
  const { data: profile } = useStudentProfile(paid);
  const { data: curriculum } = useStudentCurriculum(paid);

  // Auth gate
  useEffect(() => {
    if (meLoading) return;
    if (meError) {
      router.replace('/login');
      return;
    }
    if (me && me.paymentStatus !== 'paid') {
      router.replace('/payment');
    }
  }, [meLoading, meError, me, router]);

  // Redirect applicants to status page
  useEffect(() => {
    if (profile && profile.applicationStatus && profile.applicationStatus !== 'ACTIVE') {
      router.replace('/status');
    }
  }, [profile, router]);

  const handleTabChange = (tab: StudentPortalTab) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
  };

  const handleLogout = async () => {
    await signOut();
    router.push('/');
  };

  // Loading state
  if (meLoading || !me || !paid) {
    return (
      <div className="min-h-screen bg-brand-950 flex items-center justify-center text-slate-400">
        <div className="animate-pulse text-sm font-bold uppercase tracking-widest">
          Loading your portal…
        </div>
      </div>
    );
  }

  return (
    <div
      className={`portal-layout antialiased bg-brand-950 text-slate-200 selection:bg-accent-400/30 selection:text-white ${
        !sidebarOpen ? 'collapsed' : ''
      } ${mobileSidebarOpen ? 'mobile-sidebar-open' : ''}`}
    >
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-30">
        <Aurora colorStops={['#020617', '#007bff', '#00d2ff']} amplitude={1.0} blend={0.5} />
      </div>
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="ambient-orb bg-brand-400/20 w-[600px] h-[600px] -top-48 -left-24 animate-pulse-glow" />
      </div>

      {/* Mobile overlay */}
      <div
        className={`mobile-sidebar-overlay ${mobileSidebarOpen ? 'active' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <Link href="/" className="logo">
            <Image
              src="/images/png/logo.png"
              alt="CeTech"
              width={32}
              height={32}
              className="grayscale invert brightness-200"
            />
            <span>
              <strong>CETECH</strong> ACADEMY
            </span>
          </Link>

          {/* Progress */}
          {curriculum && (
            <div className="course-progress-container">
              <div className="progress-text">
                <span>Overall Progress</span>
                <span>{curriculum.progressPercent}%</span>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${curriculum.progressPercent}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-500 mt-2 font-medium">
                {curriculum.completedLessons}/{curriculum.totalLessons} lessons completed
              </div>
            </div>
          )}
        </div>

        {/* Navigation tabs */}
        <div className="px-4 py-3 border-b border-white/5">
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => handleTabChange(item.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                    isActive
                      ? 'bg-brand-600/20 text-accent-400 border border-brand-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Curriculum tree (only in curriculum tab) */}
        {activeTab === 'curriculum' && (
          <div className="flex-1 overflow-y-auto">
            <CurriculumSidebar />
          </div>
        )}

        {/* Profile preview in sidebar */}
        {profile && (
          <div className="p-4 border-t border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-brand-600/20 border border-brand-500/20 flex items-center justify-center overflow-hidden flex-shrink-0">
                {profile.avatarUrl || user?.imageUrl ? (
                  <Image
                    src={profile.avatarUrl || user?.imageUrl || ''}
                    alt={profile.fullName}
                    width={36}
                    height={36}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-brand-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">{profile.fullName}</p>
                <p className="text-[10px] text-slate-500 truncate">
                  {profile.studentCode || profile.email}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-500 hover:text-red-400 transition-colors rounded"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="portal-content">
        <header className="video-header">
          <div className="flex items-center gap-4">
            <button
              className="p-2 hover:bg-white/5 rounded-lg lg:hidden"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              className="p-2 hover:bg-white/5 rounded-lg hidden lg:block"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <SidebarIcon className="w-5 h-5" />
            </button>
            <div>
              <div className="header-meta">
                {activeTab === 'curriculum'
                  ? 'LEARNING PORTAL'
                  : activeTab === 'profile'
                  ? 'STUDENT PROFILE'
                  : activeTab === 'billing'
                  ? 'BILLING & PAYMENTS'
                  : 'LESSON'}
              </div>
              <h1>
                {activeTab === 'curriculum'
                  ? curriculum?.currentLessonId
                    ? 'Continue Learning'
                    : 'Your Curriculum'
                  : activeTab === 'profile'
                  ? 'Profile & Identity'
                  : activeTab === 'billing'
                  ? 'Invoices & Payments'
                  : 'Lesson'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {profile?.studentCode && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-brand-950/60 border border-brand-500/10 rounded-full">
                <GraduationCap className="w-3.5 h-3.5 text-accent-400" />
                <span className="text-[11px] font-bold font-mono tracking-wider text-accent-400">
                  {profile.studentCode}
                </span>
              </div>
            )}
            <div className="w-10 h-10 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center overflow-hidden">
              {user?.imageUrl ? (
                <Image
                  src={user.imageUrl}
                  alt={user.firstName || 'User'}
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-5 h-5 text-blue-400" />
              )}
            </div>
          </div>
        </header>

        {/* Tab Content */}
        <section className="main-content-section overflow-y-auto">
          <div className="p-6 md:p-10">
            {activeTab === 'curriculum' && <LessonViewer />}
            {activeTab === 'profile' && <StudentProfilePage />}
            {activeTab === 'billing' && <BillingPage />}
          </div>
        </section>
      </main>

      {/* Styles */}
      <style jsx>{`
        .portal-layout {
          display: grid;
          grid-template-columns: 320px 1fr;
          height: 100vh;
          transition: grid-template-columns 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          overflow: hidden;
        }
        .portal-layout.collapsed {
          grid-template-columns: 0px 1fr;
        }
        .sidebar {
          background-color: #070b14;
          border-right: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          flex-direction: column;
          z-index: 50;
          height: 100vh;
        }
        .sidebar-header {
          padding: 20px 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          position: sticky;
          top: 0;
          background-color: #0f172a;
          z-index: 10;
        }
        .logo {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #f8fafc;
          text-decoration: none;
          margin-bottom: 20px;
          font-size: 0.875rem;
          letter-spacing: 0.05em;
        }
        .course-progress-container {
          background: rgba(255, 255, 255, 0.05);
          padding: 16px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }
        .progress-text {
          display: flex;
          justify-content: space-between;
          font-size: 0.65rem;
          color: #94a3b8;
          margin-bottom: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }
        .progress-bar-bg {
          width: 100%;
          height: 12px;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 6px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(90deg, #007bff, #00d2ff);
          border-radius: 3px;
          transition: width 1s cubic-bezier(0.34, 1.56, 0.64, 1);
          box-shadow: 0 0 10px rgba(0, 123, 255, 0.4);
        }
        .portal-content {
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          height: 100vh;
          background-color: #020617;
        }
        .video-header {
          height: 80px;
          padding: 0 40px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          background: #000000;
          position: sticky;
          top: 0;
          z-index: 40;
          flex-shrink: 0;
        }
        .video-header h1 {
          margin: 0;
          font-size: 1.1rem;
          font-weight: 700;
          color: #ffffff;
        }
        .header-meta {
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.02em;
          color: #00d2ff;
          font-weight: 800;
          margin-bottom: 4px;
        }
        .main-content-section {
          flex: 1;
          overflow-y: auto;
          position: relative;
        }
        .mobile-sidebar-overlay {
          display: none;
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          z-index: 45;
        }
        @media (max-width: 1024px) {
          .portal-layout {
            grid-template-columns: 0px 1fr;
          }
          .sidebar {
            position: fixed;
            left: -320px;
            width: 320px;
            transition: left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          }
          .portal-layout.mobile-sidebar-open .sidebar {
            left: 0;
          }
          .mobile-sidebar-overlay.active {
            display: block;
          }
          .video-header {
            padding: 0 16px;
          }
        }
      `}</style>
    </div>
  );
}
