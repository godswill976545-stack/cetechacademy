'use client';

import React, { useState, useMemo } from 'react';
import {
  CheckCircle,
  Lock,
  PlayCircle,
  HelpCircle,
  HelpCircle as QuizIcon,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { useStudentCurriculum, useProgress, useUpdateProgress, useSubmitQuiz, useQuizQuestions, useLessonContent } from '@/hooks';
import { useStudentStore } from '@/store/student-store';
import ContentProtection from '@/component/elements/ContentProtection';
import WatermarkOverlay from '@/component/elements/WatermarkOverlay';
import { useStudentProfile } from '@/hooks';
import type { CurriculumLesson } from '@/services/api/student/student.types';
import type { QuizQuestion } from '@/services/api/quiz/quiz.types';

/**
 * F6 — LMS (note-based, sequential, gated)
 * F6.1 Content type: rich notes
 * F6.3 Per-lesson quiz with server-side grading
 * F6.7 Resume: student lands on their current lesson
 * F9 Content Protection: watermark + anti-copy
 */

interface QuizState {
  active: boolean;
  currentQuestionIndex: number;
  answers: Record<number, number>;
  finished: boolean;
  score: number;
  questions: QuizQuestion[];
  passingScore: number;
}

export default function LessonViewer() {
  const { selectedLessonId } = useStudentStore();
  const { data: curriculum } = useStudentCurriculum(true);
  const { data: profile } = useStudentProfile(true);
  const { data: progress = [] } = useProgress(true);
  const { data: lessonContent } = useLessonContent(selectedLessonId, !!selectedLessonId);
  const { data: quizData } = useQuizQuestions(selectedLessonId, !!selectedLessonId && lessonContent?.hasQuiz === true);
  const updateProgress = useUpdateProgress();
  const submitQuiz = useSubmitQuiz();

  const [quizState, setQuizState] = useState<QuizState>({
    active: false,
    currentQuestionIndex: 0,
    answers: {},
    finished: false,
    score: 0,
    questions: [],
    passingScore: 70,
  });

  // Find the current lesson from curriculum
  const currentLesson = useMemo(() => {
    if (!curriculum || !selectedLessonId) return null;
    for (const mod of curriculum.modules) {
      const found = mod.lessons.find((l: CurriculumLesson) => l.id === selectedLessonId);
      if (found) return found;
    }
    return null;
  }, [curriculum, selectedLessonId]);

  const isCompleted = useMemo(() => {
    if (!currentLesson) return false;
    return progress.some((p: { lessonId: string; completed: boolean }) => p.lessonId === currentLesson.id && p.completed);
  }, [currentLesson, progress]);

  // Find next lesson
  const nextLesson = useMemo(() => {
    if (!curriculum || !currentLesson) return null;
    let found = false;
    for (const mod of curriculum.modules) {
      for (const lesson of mod.lessons) {
        if (found && !lesson.locked) return lesson;
        if (lesson.id === currentLesson.id) found = true;
      }
    }
    return null;
  }, [curriculum, currentLesson]);

  const handleToggleComplete = () => {
    if (!currentLesson) return;
    const newStatus = !isCompleted;
    updateProgress.mutate({ lessonId: currentLesson.id, completed: newStatus });
  };

  // Quiz handlers — F6.3 Per-lesson quiz
  const startQuiz = () => {
    if (quizData && quizData.questions.length > 0) {
      setQuizState({
        active: true,
        currentQuestionIndex: 0,
        answers: {},
        finished: false,
        score: 0,
        questions: quizData.questions,
        passingScore: quizData.passingScore,
      });
    }
  };

  const handleAnswerSelect = (qIdx: number, aIdx: number) => {
    setQuizState((prev) => ({ ...prev, answers: { ...prev.answers, [qIdx]: aIdx } }));
  };

  const nextQuestion = () => {
    if (quizState.currentQuestionIndex < quizState.questions.length - 1) {
      setQuizState((prev) => ({ ...prev, currentQuestionIndex: prev.currentQuestionIndex + 1 }));
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    if (!currentLesson || submitQuiz.isPending) return;
    try {
      const result = await submitQuiz.mutateAsync({
        lessonId: currentLesson.id,
        answers: quizState.answers,
      });
      setQuizState((prev) => ({ ...prev, finished: true, score: result.score }));
    } catch {
      setQuizState((prev) => ({ ...prev, finished: true, score: 0 }));
    }
  };

  const resetQuiz = () => {
    setQuizState({
      active: false,
      currentQuestionIndex: 0,
      answers: {},
      finished: false,
      score: 0,
      questions: [],
      passingScore: 70,
    });
  };

  // No lesson selected
  if (!selectedLessonId || !currentLesson) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-brand-600/10 flex items-center justify-center mb-6">
          <PlayCircle className="w-10 h-10 text-brand-400" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Select a Lesson</h3>
        <p className="text-sm text-slate-400 max-w-sm">
          Choose a lesson from the curriculum sidebar to begin learning. Lessons unlock sequentially
          as you complete previous ones.
        </p>
      </div>
    );
  }

  // Locked lesson
  if (currentLesson.locked) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-slate-800/50 flex items-center justify-center mb-6">
          <Lock className="w-10 h-10 text-slate-500" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Lesson Locked</h3>
        <p className="text-sm text-slate-400 max-w-sm">
          Complete the previous lessons and their quizzes to unlock this content.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Watermark overlay — F9.2 */}
      {profile && profile.studentCode && (
        <WatermarkOverlay
          studentName={profile.fullName}
          studentCode={profile.studentCode}
        />
      )}

      {/* Lesson Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white mb-1">{currentLesson.title}</h2>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            {currentLesson.duration && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {currentLesson.duration}
              </span>
            )}
            <span className="capitalize">{currentLesson.type}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {currentLesson.type === 'video' && (
            <button
              onClick={handleToggleComplete}
              disabled={updateProgress.isPending}
              className={`duo-btn duo-btn-sm ${
                isCompleted ? 'duo-btn-success' : 'duo-btn-primary'
              }`}
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              {isCompleted ? 'Completed' : 'Mark Complete'}
            </button>
          )}
          {nextLesson && (
            <button
              onClick={() => {
                const { selectLesson } = useStudentStore.getState();
                selectLesson(nextLesson.id);
              }}
              className="duo-btn duo-btn-secondary duo-btn-sm"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          )}
        </div>
      </div>

      <ContentProtection>
        {/* Video Player */}
        {currentLesson.type === 'video' && (
          <div className="rounded-2xl overflow-hidden border border-white/5 bg-black mb-8">
            <div className="aspect-video bg-brand-950 flex items-center justify-center">
              <div className="text-center">
                <PlayCircle className="w-16 h-16 text-brand-400/30 mx-auto mb-4" />
                <p className="text-sm text-slate-500">Video content will load here</p>
                <p className="text-xs text-slate-600 mt-1">
                  Lesson: {currentLesson.title}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Lesson Content — F6.1 Rich notes (from API or fallback) */}
        <div className="surface-panel rounded-2xl p-8 mb-8">
          <h3 className="text-lg font-bold text-white mb-4">Lesson Notes</h3>
          <div className="prose prose-invert max-w-none text-slate-300 text-sm leading-relaxed">
            {lessonContent?.contentMarkdown ? (
              <div dangerouslySetInnerHTML={{ __html: lessonContent.contentMarkdown }} />
            ) : (
              <>
                <p>
                  This lesson covers the fundamental concepts of <strong>{currentLesson.title}</strong>.
                  Pay close attention to the key principles and practical applications discussed.
                </p>
                <p>
                  As you read through the notes, try to connect each concept to real-world scenarios.
                  The quiz at the end will test your understanding of the core ideas.
                </p>
              </>
            )}
          </div>
        </div>
      </ContentProtection>

      {/* Quiz Section — F6.3 */}
      {currentLesson.type === 'quiz' && (
        <div className="surface-panel rounded-2xl p-8">
          {!quizState.active && !quizState.finished ? (
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <QuizIcon className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Knowledge Check</h3>
              <p className="text-slate-400 mb-8">
                Test your understanding of the concepts covered in this module.
              </p>
              <div className="flex justify-center gap-4 mb-8">
                <div className="px-4 py-2 bg-slate-800/50 rounded-lg text-xs font-semibold text-slate-300">
                  <span className="text-slate-500">QUESTIONS:</span>{' '}
                  {quizData?.questions.length || quizState.questions.length || 0}
                </div>
                <div className="px-4 py-2 bg-slate-800/50 rounded-lg text-xs font-semibold text-slate-300">
                  <span className="text-slate-500">PASSING SCORE:</span> {quizData?.passingScore || quizState.passingScore}%
                </div>
              </div>
              <button className="duo-btn duo-btn-primary" onClick={startQuiz}>
                Start Assessment
              </button>
            </div>
          ) : quizState.active && !quizState.finished ? (
            <div>
              <div className="flex justify-between items-center mb-6">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-widest">
                  Question {quizState.currentQuestionIndex + 1} of {quizState.questions.length}
                </span>
                <div className="h-1.5 w-32 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{
                      width: `${((quizState.currentQuestionIndex + 1) / quizState.questions.length) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <h4 className="text-lg font-semibold text-white mb-6">
                {quizState.questions[quizState.currentQuestionIndex].text}
              </h4>
              <div className="space-y-3">
                {quizState.questions[quizState.currentQuestionIndex].options.map((opt, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-all ${
                      quizState.answers[quizState.currentQuestionIndex] === idx
                        ? 'bg-blue-500/10 border-blue-500'
                        : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                    }`}
                    onClick={() => handleAnswerSelect(quizState.currentQuestionIndex, idx)}
                  >
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        quizState.answers[quizState.currentQuestionIndex] === idx
                          ? 'border-blue-500 bg-blue-500'
                          : 'border-slate-500'
                      }`}
                    >
                      {quizState.answers[quizState.currentQuestionIndex] === idx && (
                        <div className="w-2 h-2 rounded-full bg-white" />
                      )}
                    </div>
                    <span className="text-sm text-slate-200">{opt}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-end mt-8">
                <button
                  className="duo-btn duo-btn-primary"
                  onClick={nextQuestion}
                  disabled={
                    quizState.answers[quizState.currentQuestionIndex] === undefined ||
                    submitQuiz.isPending
                  }
                >
                  {quizState.currentQuestionIndex === quizState.questions.length - 1
                    ? 'Finish Quiz'
                    : 'Next Question'}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <div
                className="w-24 h-24 rounded-full border-4 flex items-center justify-center text-2xl font-bold mx-auto mb-4"
                style={{
                  borderColor: quizState.score >= quizState.passingScore ? '#10b981' : '#ef4444',
                  color: quizState.score >= quizState.passingScore ? '#10b981' : '#ef4444',
                  boxShadow: `0 0 20px ${quizState.score >= quizState.passingScore ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                }}
              >
                {quizState.score}%
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                {quizState.score >= quizState.passingScore ? 'Assessment Passed!' : 'Assessment Failed'}
              </h3>
              <p className="text-slate-400 mb-8">
                {quizState.score >= quizState.passingScore
                  ? "Excellent work! You've mastered the concepts in this module."
                  : `You didn't reach the passing score of ${quizState.passingScore}%. Review the content and try again.`}
              </p>
              <div className="flex justify-center gap-4">
                <button className="duo-btn duo-btn-secondary" onClick={resetQuiz}>
                  Retake Quiz
                </button>
                {quizState.score >= quizState.passingScore && nextLesson && (
                  <button
                    className="duo-btn duo-btn-primary"
                    onClick={() => {
                      const { selectLesson } = useStudentStore.getState();
                      selectLesson(nextLesson.id);
                    }}
                  >
                    Continue
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
