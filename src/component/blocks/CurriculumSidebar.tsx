'use client';

import React, { useMemo } from 'react';
import {
  ChevronDown,
  ChevronUp,
  PlayCircle,
  HelpCircle,
  CheckCircle,
  Lock,
  Circle,
  BookOpen,
} from 'lucide-react';
import { useStudentCurriculum } from '@/hooks';
import { useStudentStore } from '@/store/student-store';
import type { CurriculumLesson, CurriculumModule } from '@/services/api/student/student.types';

/**
 * F5 — Course Outline / Curriculum
 * F5.1 Full curriculum for track+level: modules → lessons, ordered, with completion state
 * F5.3 Clearly shows completed, current, and locked lessons
 */

function getLessonIcon(lesson: CurriculumLesson, isActive: boolean) {
  if (lesson.completed) return <CheckCircle className="w-4 h-4 text-emerald-400" />;
  if (lesson.locked) return <Lock className="w-4 h-4 text-slate-600" />;
  if (lesson.isCurrent) return <PlayCircle className="w-4 h-4 text-accent-400" />;
  if (lesson.type === 'quiz') return <HelpCircle className="w-4 h-4 text-slate-400" />;
  return <Circle className="w-4 h-4 text-slate-500" />;
}

export default function CurriculumSidebar() {
  const { data: curriculum, isLoading } = useStudentCurriculum(true);
  const { selectedLessonId, selectLesson } = useStudentStore();

  // Auto-select current lesson on first load
  const autoSelected = useMemo(() => {
    if (curriculum?.currentLessonId && !selectedLessonId) {
      return curriculum.currentLessonId;
    }
    return selectedLessonId;
  }, [curriculum?.currentLessonId, selectedLessonId]);

  // Use auto-selected if available
  const effectiveLessonId = autoSelected || selectedLessonId;

  const handleLessonClick = (lesson: CurriculumLesson) => {
    if (lesson.locked) return;
    selectLesson(lesson.id);
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="h-4 bg-white/5 rounded w-3/4 mb-2" />
            <div className="h-3 bg-white/5 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (!curriculum || curriculum.modules.length === 0) {
    return (
      <div className="p-6 text-center text-slate-400">
        <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">No curriculum available yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {curriculum.modules.map((mod: CurriculumModule) => (
        <ModuleSection
          key={mod.id}
          module={mod}
          selectedLessonId={effectiveLessonId}
          onLessonClick={handleLessonClick}
        />
      ))}
    </div>
  );
}

function ModuleSection({
  module: mod,
  selectedLessonId,
  onLessonClick,
}: {
  module: CurriculumModule;
  selectedLessonId: string | null;
  onLessonClick: (lesson: CurriculumLesson) => void;
}) {
  const [expanded, setExpanded] = React.useState(true);
  const completedCount = mod.lessons.filter((l) => l.completed).length;
  const totalCount = mod.lessons.length;

  return (
    <div className="border-b border-white/5">
      <div
        className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-white/[0.02] transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider truncate">
            {mod.title}
          </h4>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {completedCount}/{totalCount} lessons
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
        )}
      </div>

      <div
        className="overflow-hidden transition-all duration-300"
        style={{ maxHeight: expanded ? `${totalCount * 80}px` : '0px' }}
      >
        {mod.lessons.map((lesson) => {
          const isActive = lesson.id === selectedLessonId;
          return (
            <div
              key={lesson.id}
              className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-all duration-200 ${
                lesson.locked
                  ? 'opacity-40 cursor-not-allowed'
                  : isActive
                  ? 'bg-brand-600/15 border-l-2 border-accent-400'
                  : 'hover:bg-white/[0.02] border-l-2 border-transparent'
              }`}
              onClick={() => onLessonClick(lesson)}
            >
              {getLessonIcon(lesson, isActive)}
              <div className="flex-1 min-w-0">
                <p
                  className={`text-xs font-medium truncate ${
                    isActive ? 'text-white' : lesson.completed ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {lesson.title}
                </p>
                {lesson.duration && (
                  <p className="text-[10px] text-slate-600 mt-0.5">{lesson.duration}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
