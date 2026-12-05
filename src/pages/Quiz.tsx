import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  Sparkles,
  BookOpen,
  Check,
  X,
  HelpCircle,
  ChevronDown,
  Lock,
  Terminal,
} from 'lucide-react';
import lessonContent from '../content/lesson.json';
import quizContent from '../content/quiz.json';
import { getProgress } from '../utils/progress';
import {
  updateProgress,
  isQuizGuideSeen,
  setQuizGuideSeen,
  getQuizState,
  saveQuizState,
} from '../utils/storage';
import { STORAGE_EVENTS } from '../utils/storageKeys';
import {
  isQuizUnlocked,
  isLabUnlocked,
  LAB_UNLOCK_SCORE,
  TOTAL_LESSONS,
} from '../utils/constants';
import { QuizQuestion, QuizState, QuizAttempt, QuizLastResult } from '../types';
import { ProgressRing } from '../components/ProgressRing';
import { APP_NAME } from '../config/brand';

interface QuestionState {
  answered: boolean;
  selectedOption: number | null;
  isCorrect: boolean;
}

export const Quiz: React.FC = () => {
  const questions: QuizQuestion[] = quizContent.questions;
  const totalQuestions = questions.length; // 10

  // Synchronously compute initial completion, attempt resume, and guide state on first render
  const initialProg = getProgress();
  const initialQuizState = getQuizState();
  const initialGuideSeen = isQuizGuideSeen();

  const hasAttempt =
    initialQuizState.attempt !== null &&
    typeof initialQuizState.attempt.index === 'number' &&
    initialQuizState.attempt.index >= 0 &&
    initialQuizState.attempt.index < totalQuestions;

  const initialCompleted = !hasAttempt && initialProg.quizBest !== null;

  const initialAnswers = hasAttempt
    ? [...initialQuizState.attempt!.answers]
    : Array(totalQuestions).fill(null);

  const initialIndex = hasAttempt ? initialQuizState.attempt!.index : 0;
  const initialSelected = hasAttempt ? initialAnswers[initialIndex] : null;

  const [prog, setProg] = useState(initialProg);
  const [quizState, setQuizState] = useState<QuizState>(initialQuizState);
  const [currentIndex, setCurrentIndex] = useState<number>(initialIndex);
  const [answers, setAnswers] = useState<(number | null)[]>(initialAnswers);
  const [selectedOption, setSelectedOption] = useState<number | null>(initialSelected);

  const [score, setScore] = useState<number>(() => {
    return initialAnswers.reduce((acc: number, ans, idx) => {
      if (ans !== null && ans === questions[idx].answerIndex) {
        return acc + 1;
      }
      return acc;
    }, 0);
  });

  const [answersState, setAnswersState] = useState<Record<number, QuestionState>>(() => {
    const map: Record<number, QuestionState> = {};
    initialAnswers.forEach((ans, idx) => {
      if (ans !== null && idx < totalQuestions) {
        map[idx] = {
          answered: true,
          selectedOption: ans,
          isCorrect: ans === questions[idx].answerIndex,
        };
      }
    });
    return map;
  });

  const [isFinished, setIsFinished] = useState<boolean>(initialCompleted);
  const [isRevisit, setIsRevisit] = useState<boolean>(initialCompleted);
  const [isNewHigh, setIsNewHigh] = useState<boolean>(false);
  const [reviewQuestionIndex, setReviewQuestionIndex] = useState<number | null>(null);
  const [expandedBreakdown, setExpandedBreakdown] = useState<Record<number, boolean>>({});

  // Guide modal: Show only if quiz guide has not been seen and there are no answers yet
  const [showGuide, setShowGuide] = useState<boolean>(() => {
    if (initialCompleted) return false;
    if (initialGuideSeen) return false;
    const hasAnyAnswer = initialAnswers.some((a) => a !== null);
    if (hasAnyAnswer) return false;
    return true;
  });

  const helpBtnRef = useRef<HTMLButtonElement | null>(null);
  const guideModalRef = useRef<HTMLDivElement | null>(null);
  const startQuizBtnRef = useRef<HTMLButtonElement | null>(null);
  const triggerElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    document.title = `Quiz Challenge — ${lessonContent.meta.title} · ${APP_NAME}`;
  }, []);

  // Listen for storage / quiz state changes
  useEffect(() => {
    const handleStorageChange = () => {
      setProg(getProgress());
      setQuizState(getQuizState());
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, handleStorageChange);
    window.addEventListener(STORAGE_EVENTS.QUIZ_STATE_CHANGED, handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, handleStorageChange);
      window.removeEventListener(STORAGE_EVENTS.QUIZ_STATE_CHANGED, handleStorageChange);
    };
  }, []);

  const quizUnlocked = isQuizUnlocked(prog);

  const handleDismissGuide = () => {
    setQuizGuideSeen(true);
    setShowGuide(false);
    if (triggerElRef.current) {
      triggerElRef.current.focus();
    }
  };

  const handleOpenGuide = () => {
    triggerElRef.current = helpBtnRef.current;
    setShowGuide(true);
  };

  // Focus trap and Escape listener for guide modal
  useEffect(() => {
    if (!quizUnlocked || !showGuide) return;

    const timer = setTimeout(() => {
      startQuizBtnRef.current?.focus();
    }, 50);

    const handleModalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleDismissGuide();
        return;
      }

      if (e.key === 'Tab' && guideModalRef.current) {
        const focusable = guideModalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleModalKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleModalKeyDown);
    };
  }, [quizUnlocked, showGuide]);

  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedOption !== null;

  // 1) Answering: write the attempt to quiz state storage after every answer
  const handleSelectOption = (index: number) => {
    if (isAnswered) return; // Locked once answered, can never be changed
    const correct = index === currentQuestion.answerIndex;
    setSelectedOption(index);

    const updatedAnswers = [...answers];
    updatedAnswers[currentIndex] = index;
    setAnswers(updatedAnswers);

    if (correct) {
      setScore((prev) => prev + 1);
    }

    setAnswersState((prev) => ({
      ...prev,
      [currentIndex]: {
        answered: true,
        selectedOption: index,
        isCorrect: correct,
      },
    }));

    const curState = getQuizState();
    const updatedState: QuizState = {
      ...curState,
      v: 1,
      attempt: {
        answers: updatedAnswers,
        index: currentIndex,
      },
    };
    saveQuizState(updatedState);
    setQuizState(updatedState);
  };

  // 1) Next: write the attempt to quiz state storage after every Next
  const handleNext = () => {
    if (!isAnswered) return;

    if (currentIndex < totalQuestions - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setSelectedOption(answers[nextIdx]);

      const curState = getQuizState();
      const updatedState: QuizState = {
        ...curState,
        v: 1,
        attempt: {
          answers,
          index: nextIdx,
        },
      };
      saveQuizState(updatedState);
      setQuizState(updatedState);

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // 3) Finishing (after last question): compute score, set last = {answers, score},
      //    set attempt = null, update progress.quizBest only if higher,
      //    then show results screen.
      const finalScore = answers.reduce((acc: number, ans, idx) => {
        return ans === questions[idx].answerIndex ? acc + 1 : acc;
      }, 0);

      const curState = getQuizState();
      const newLast: QuizLastResult = {
        answers: answers as number[],
        score: finalScore,
      };

      const finalQuizState: QuizState = {
        v: 1,
        attempt: null,
        last: newLast,
      };

      saveQuizState(finalQuizState);
      setQuizState(finalQuizState);

      const currentProgress = getProgress();
      const prevBest = currentProgress.quizBest;

      if (prevBest === null || finalScore > prevBest) {
        updateProgress({ quizBest: finalScore });
        setIsNewHigh(true);
      }

      setIsFinished(true);
      setIsRevisit(false);
      setReviewQuestionIndex(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Restart quiz: discards attempt and starts over from Q1 with confirmation
  const handleRestartQuiz = () => {
    if (window.confirm('Restart the quiz? Your current attempt progress will be discarded.')) {
      const curState = getQuizState();
      const updated: QuizState = {
        ...curState,
        v: 1,
        attempt: null,
      };
      saveQuizState(updated);
      setQuizState(updated);

      setAnswers(Array(totalQuestions).fill(null));
      setCurrentIndex(0);
      setSelectedOption(null);
      setScore(0);
      setAnswersState({});
      setIsFinished(false);
      setIsRevisit(false);
      setIsNewHigh(false);
      setReviewQuestionIndex(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // 5) "Retake Quiz": starts a new attempt (attempt = fresh, last kept until new one finishes)
  const handleRetake = () => {
    const curState = getQuizState();
    const freshAttempt: QuizAttempt = {
      answers: Array(totalQuestions).fill(null),
      index: 0,
    };
    const newState: QuizState = {
      v: 1,
      attempt: freshAttempt,
      last: curState.last,
    };
    saveQuizState(newState);
    setQuizState(newState);

    setAnswers(Array(totalQuestions).fill(null));
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setAnswersState({});
    setIsFinished(false);
    setIsRevisit(false);
    setIsNewHigh(false);
    setReviewQuestionIndex(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Keyboard shortcut listener: A-D or 1-4 selects options, Enter goes to next
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!quizUnlocked) return;
      if (showGuide) return; // Shortcuts disabled while modal is open
      if (isFinished) return; // Shortcuts disabled on results / review screen

      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const key = e.key.toLowerCase();
      if (!isAnswered) {
        if (key === 'a' || key === '1') {
          handleSelectOption(0);
        } else if (key === 'b' || key === '2') {
          handleSelectOption(1);
        } else if (key === 'c' || key === '3') {
          handleSelectOption(2);
        } else if (key === 'd' || key === '4') {
          handleSelectOption(3);
        }
      } else {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quizUnlocked, currentIndex, isAnswered, score, showGuide, isFinished, answers]);

  const answeredCount = answers.filter((a) => a !== null).length;
  const answeredPercent = Math.round((answeredCount / totalQuestions) * 100);

  // Score band message
  const getScoreBand = (s: number) => {
    if (s === totalQuestions) {
      return {
        badge: 'Mastery',
        badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
        message: 'Flawless! You have a strong command of packet analysis, the Wireshark interface, packet layers, and display filters.',
      };
    } else if (s >= 8) {
      return {
        badge: 'Great Job',
        badgeColor: 'bg-cyberBlue/20 text-cyberBlue border-cyberBlue/40',
        message: 'Strong performance! You have a solid grasp of packet details, TCP flags, HTTP status codes, and display filters.',
      };
    } else if (s >= 6) {
      return {
        badge: 'Good Effort',
        badgeColor: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
        message: 'Good effort! Review the packet layers, flags, and display filters to strengthen your understanding.',
      };
    } else {
      return {
        badge: 'Keep Practicing',
        badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
        message: 'Revisit the lesson sections on the Wireshark interface, packet details, and display filters, then try again.',
      };
    }
  };

  const optionLetters = ['A', 'B', 'C', 'D'];

  // LOCKED STATE: Course Syllabus must be completed before taking the quiz
  if (!quizUnlocked) {
    const firstIncompleteSection =
      lessonContent.sections.find((s) => !prog.lessonDone.includes(s.id))?.id ??
      prog.lastSection ??
      1;

    return (
      <div className="w-full max-w-3xl mx-auto py-6 sm:py-10 space-y-6">
        <div className="p-6 sm:p-10 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-midnight/80 border border-deepIndigo flex items-center justify-center text-techGray shrink-0 shadow-inner">
              <Lock className="w-7 h-7 text-techGray" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
                Quiz Challenge Locked
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Complete the Course Syllabus First
              </h1>
            </div>
          </div>

          <p className="text-techGray text-sm sm:text-base leading-relaxed">
            Finish all {TOTAL_LESSONS} sections of the Course Syllabus to unlock the Quiz Challenge.
          </p>

          <div className="pt-5 border-t border-deepIndigo/80 space-y-3.5">
            <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
              Required Prerequisite
            </span>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-midnight/70 border border-deepIndigo gap-3">
              <div className="flex items-start gap-3.5">
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Course Syllabus</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md border bg-rose-500/15 text-rose-300 border-rose-500/30">
                      Not done
                    </span>
                  </div>
                  <span className="text-xs text-techGray mt-0.5 block">
                    Completed {prog.lessonCount} of {TOTAL_LESSONS} sections
                  </span>
                </div>
              </div>
              <Link
                to={`/lesson/${firstIncompleteSection}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-cyberBlue bg-surfaceRaised hover:bg-surfaceRaised/80 border border-deepIndigo hover:border-cyberBlue/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue self-start sm:self-auto"
              >
                <span>Go to Lesson</span>
                <span>→</span>
              </Link>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-techGray hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 6) READ-ONLY REVIEW STATE for a single question
  if (isFinished && reviewQuestionIndex !== null) {
    const q = questions[reviewQuestionIndex];
    const userAns = quizState.last ? quizState.last.answers[reviewQuestionIndex] : null;
    const isCorrect = userAns === q.answerIndex;

    return (
      <div className="w-full flex flex-col justify-between space-y-6 animate-fadeIn">
        {/* Review Header Navigation */}
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <button
            onClick={() => setReviewQuestionIndex(null)}
            className="inline-flex items-center gap-1.5 text-techGray hover:text-cyberBlue transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Results</span>
          </button>

          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-surfaceRaised border border-deepIndigo text-techGray">
              Review Mode · Read-Only
            </span>
            <span className="font-bold text-white text-xs sm:text-sm">
              Question {reviewQuestionIndex + 1} of {totalQuestions}
            </span>
          </div>
        </div>

        {/* Main Review Question Display */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 xl:col-span-9 p-6 sm:p-8 lg:p-10 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
                  Question {reviewQuestionIndex + 1}
                </span>
                {userAns !== null && userAns !== undefined && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                      isCorrect
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                    }`}
                  >
                    {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span>{isCorrect ? 'Correct Pick' : 'Incorrect Pick'}</span>
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white leading-snug">
                {q.prompt}
              </h2>
            </div>

            {/* Read-Only Options */}
            <div className="space-y-3.5">
              {q.options.map((optionText, optIdx) => {
                const isCorrectOption = optIdx === q.answerIndex;
                const isChosenOption = optIdx === userAns;

                let optionStyle = 'opacity-40 border-transparent bg-midnight/30 text-techGray cursor-default';
                let badgeStyle = 'bg-midnight/60 text-techGray/60 border-transparent';

                if (isCorrectOption) {
                  optionStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-100 shadow-glow cursor-default';
                  badgeStyle = 'bg-emerald-500 text-midnight font-bold border-emerald-400';
                } else if (isChosenOption) {
                  optionStyle = 'bg-rose-500/20 border-rose-500 text-rose-100 shadow-glow cursor-default';
                  badgeStyle = 'bg-rose-500 text-white font-bold border-rose-400';
                }

                return (
                  <div
                    key={optIdx}
                    className={`w-full p-5 sm:p-6 rounded-2xl border text-left flex items-start justify-between gap-4 min-h-[64px] ${optionStyle}`}
                  >
                    <div className="flex items-start gap-4 flex-1">
                      <span
                        className={`w-8 h-8 rounded-xl border flex items-center justify-center text-xs font-black shrink-0 mt-0.5 ${badgeStyle}`}
                      >
                        {optionLetters[optIdx] || optIdx + 1}
                      </span>
                      <span className="text-base sm:text-lg font-medium leading-relaxed">
                        {optionText}
                      </span>
                    </div>

                    <div className="shrink-0 mt-1">
                      {isCorrectOption ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-400 drop-shadow-sm" />
                      ) : isChosenOption ? (
                        <XCircle className="w-6 h-6 text-rose-400 drop-shadow-sm" />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Explanation */}
            <div className="p-5 sm:p-6 rounded-2xl bg-midnight/90 border border-deepIndigo space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-techGray">
                Explanation
              </span>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-normal">
                {q.explanation}
              </p>
            </div>

            {/* Review Step Controls */}
            <div className="pt-4 flex items-center justify-between border-t border-deepIndigo/80">
              <button
                onClick={() => setReviewQuestionIndex((prev) => (prev! > 0 ? prev! - 1 : 0))}
                disabled={reviewQuestionIndex === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-surfaceRaised hover:bg-surfaceRaised/80 disabled:opacity-40 disabled:cursor-not-allowed text-white border border-deepIndigo"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                onClick={() => setReviewQuestionIndex(null)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-royalBlue hover:bg-blue-600 text-white shadow-glow"
              >
                <span>Back to Results</span>
              </button>

              <button
                onClick={() =>
                  setReviewQuestionIndex((prev) =>
                    prev! < totalQuestions - 1 ? prev! + 1 : totalQuestions - 1
                  )
                }
                disabled={reviewQuestionIndex === totalQuestions - 1}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-surfaceRaised hover:bg-surfaceRaised/80 disabled:opacity-40 disabled:cursor-not-allowed text-white border border-deepIndigo"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right-Hand Review Dot Panel */}
          <div className="hidden lg:block lg:col-span-4 xl:col-span-3 p-6 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-5 sticky top-6">
            <div className="flex items-center justify-between pb-3 border-b border-deepIndigo/80">
              <span className="text-xs font-bold uppercase tracking-wider text-techGray">
                Review ({totalQuestions})
              </span>
              <button
                onClick={() => setReviewQuestionIndex(null)}
                className="text-xs font-bold text-cyberBlue hover:underline"
              >
                Done
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2.5">
              {questions.map((item, idx) => {
                const uAns = quizState.last ? quizState.last.answers[idx] : null;
                const correct = uAns === item.answerIndex;
                const isSelected = idx === reviewQuestionIndex;

                let dotStyle = 'bg-midnight text-techGray border-deepIndigo';
                if (uAns !== null && uAns !== undefined) {
                  if (correct) {
                    dotStyle = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-glow';
                  } else {
                    dotStyle = 'bg-rose-500/20 text-rose-400 border-rose-500/50';
                  }
                }

                if (isSelected) {
                  dotStyle += ' ring-2 ring-cyberBlue scale-105';
                }

                return (
                  <button
                    key={item.id}
                    onClick={() => setReviewQuestionIndex(idx)}
                    className={`h-11 rounded-xl border flex flex-col items-center justify-center text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${dotStyle}`}
                    title={`Question ${idx + 1}`}
                  >
                    <span>{idx + 1}</span>
                    {uAns !== null && uAns !== undefined && (
                      <span className="text-xs leading-none mt-0.5">
                        {correct ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <X className="w-3.5 h-3.5 text-rose-400" />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-deepIndigo/60">
              <button
                onClick={() => setReviewQuestionIndex(null)}
                className="w-full py-2.5 rounded-xl bg-surfaceRaised hover:bg-surfaceRaised/80 text-white text-xs font-bold border border-deepIndigo transition-colors text-center"
              >
                Back to Results
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4) RESULTS SCREEN
  if (isFinished) {
    const finalProgress = getProgress();
    const hasLast =
      quizState.last !== null &&
      Array.isArray(quizState.last.answers) &&
      typeof quizState.last.score === 'number';

    const lastScore = hasLast ? quizState.last!.score : null;
    const bestScore = finalProgress.quizBest ?? (lastScore ?? score);
    const displayScore = hasLast ? lastScore! : bestScore;
    const band = getScoreBand(displayScore);
    const scorePercentage = Math.round((displayScore / totalQuestions) * 100);

    return (
      <div className="w-full flex justify-center py-6 sm:py-10 animate-fadeIn">
        <div className="w-full max-w-4xl bg-surface border border-deepIndigo rounded-3xl p-6 sm:p-10 shadow-card backdrop-blur-xl space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left Column: Score Ring & Badge */}
            <div className="md:col-span-5 flex flex-col items-center text-center p-6 bg-midnight/80 rounded-3xl border border-deepIndigo space-y-4">
              <div className="relative">
                <ProgressRing percentage={scorePercentage} size={160} strokeWidth={14} />
                {!isRevisit && isNewHigh && (
                  <span className="absolute -top-3 -right-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500 text-midnight text-xs font-black uppercase shadow-lg">
                    <Sparkles className="w-3.5 h-3.5" />
                    New High!
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <span
                  className={`inline-flex items-center px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${band.badgeColor}`}
                >
                  {band.badge}
                </span>
                <div className="text-2xl font-black text-white">
                  {hasLast
                    ? `Last attempt: ${lastScore}/${totalQuestions}`
                    : `Best score: ${bestScore}/${totalQuestions}`}
                </div>
                <div className="text-sm font-semibold text-cyberBlue">
                  {scorePercentage}% {hasLast ? 'Score' : 'Saved Best'}
                </div>
              </div>
            </div>

            {/* Right Column: Score Comparison, Message & Actions */}
            <div className="md:col-span-7 space-y-6 flex flex-col justify-between">
              <div className="space-y-3">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {isRevisit ? 'Quiz Challenge Completed' : 'Quiz Challenge Complete!'}
                </h1>
                <p className="text-techGray text-sm sm:text-base leading-relaxed">
                  {band.message}
                </p>
              </div>

              {/* Status & Scores Display */}
              {hasLast ? (
                <div className="grid grid-cols-2 gap-4 p-5 rounded-2xl bg-midnight/70 border border-deepIndigo">
                  <div className="space-y-1">
                    <span className="text-xs text-techGray font-semibold uppercase tracking-wider">
                      Last attempt
                    </span>
                    <div className="text-2xl sm:text-3xl font-black text-white">
                      {lastScore}
                      <span className="text-techGray text-base font-bold">/{totalQuestions}</span>
                    </div>
                  </div>

                  <div className="space-y-1 border-l border-deepIndigo/80 pl-4">
                    <span className="text-xs text-techGray font-semibold uppercase tracking-wider">
                      Best score
                    </span>
                    <div className="text-2xl sm:text-3xl font-black text-purple-300">
                      {bestScore}
                      <span className="text-techGray text-base font-bold">/{totalQuestions}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-midnight/70 border border-deepIndigo flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-xs text-techGray font-semibold uppercase tracking-wider">
                      Best score
                    </span>
                    <div className="text-2xl sm:text-3xl font-black text-purple-300">
                      {bestScore}
                      <span className="text-techGray text-base font-bold">/{totalQuestions}</span>
                    </div>
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Completed
                  </span>
                </div>
              )}

              {/* Action Buttons with Note */}
              <div className="pt-2 space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleRetake}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-royalBlue hover:bg-blue-600 text-white font-bold text-sm shadow-glow hover:shadow-glow-lg transition-all active:scale-95 border border-cyberBlue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retake Quiz</span>
                  </button>

                  {isLabUnlocked(finalProgress) && (
                    <Link
                      to="/lab"
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold text-sm border border-emerald-500/40 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
                    >
                      <Terminal className="w-4 h-4" />
                      <span>Go to Lab Guide</span>
                    </Link>
                  )}

                  <Link
                    to="/"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-surfaceRaised hover:bg-surfaceRaised/80 text-white font-bold text-sm border border-deepIndigo hover:border-cyberBlue/40 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
                  >
                    <span>Back to Home</span>
                  </Link>

                  <Link
                    to="/lesson/1"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-techGray hover:text-white font-semibold text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
                  >
                    <BookOpen className="w-4 h-4 text-cyberBlue" />
                    <span>Review Lessons</span>
                  </Link>
                </div>

                <p className="text-xs text-techGray pl-1 font-medium">
                  Your best score is kept.
                  {bestScore < LAB_UNLOCK_SCORE
                    ? ` Score at least ${LAB_UNLOCK_SCORE}/${totalQuestions} to unlock the Lab Guide.`
                    : ' Lab Guide unlocked!'}
                </p>
              </div>
            </div>
          </div>

          {/* 6) Question Dots Panel when last attempt exists */}
          {hasLast && (
            <div className="pt-4 border-t border-deepIndigo/80 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-techGray uppercase tracking-wider">
                <span>Question Overview (click a dot to review)</span>
                <span className="text-cyberBlue font-bold">{lastScore} of {totalQuestions} Correct</span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {questions.map((q, idx) => {
                  const userAns = quizState.last!.answers[idx];
                  const isCorrect = userAns === q.answerIndex;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setReviewQuestionIndex(idx)}
                      className={`h-12 rounded-xl border flex flex-col items-center justify-center text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue hover:scale-105 ${
                        isCorrect
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 hover:bg-emerald-500/30 shadow-glow'
                          : 'bg-rose-500/20 text-rose-400 border-rose-500/50 hover:bg-rose-500/30'
                      }`}
                      title={`Review Question ${idx + 1}: ${isCorrect ? 'Correct' : 'Incorrect'}`}
                    >
                      <span>{idx + 1}</span>
                      <span className="text-xs leading-none mt-0.5">
                        {isCorrect ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <X className="w-3.5 h-3.5 text-rose-400" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4) Full 10-Question Expandable Breakdown */}
          {hasLast && (
            <div className="pt-2 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>Question Breakdown</span>
                  <span className="text-xs font-normal text-techGray">(Click row to expand)</span>
                </h3>
                <button
                  onClick={() => {
                    const allOpen = Object.keys(expandedBreakdown).length === totalQuestions;
                    if (allOpen) {
                      setExpandedBreakdown({});
                    } else {
                      const all: Record<number, boolean> = {};
                      for (let i = 0; i < totalQuestions; i++) all[i] = true;
                      setExpandedBreakdown(all);
                    }
                  }}
                  className="text-xs font-bold text-cyberBlue hover:underline"
                >
                  {Object.keys(expandedBreakdown).length === totalQuestions
                    ? 'Collapse All'
                    : 'Expand All'}
                </button>
              </div>

              <div className="space-y-2.5">
                {questions.map((q, idx) => {
                  const userAns = quizState.last!.answers[idx];
                  const isCorrect = userAns === q.answerIndex;
                  const isOpen = !!expandedBreakdown[idx];

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl bg-midnight/70 border border-deepIndigo overflow-hidden transition-colors"
                    >
                      <button
                        onClick={() =>
                          setExpandedBreakdown((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="w-full p-4 flex items-center justify-between gap-4 text-left hover:bg-surfaceRaised/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
                        aria-expanded={isOpen}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 ${
                              isCorrect
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                                : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="font-semibold text-sm sm:text-base text-white truncate">
                            {q.prompt}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {isCorrect ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                              <CheckCircle2 className="w-4 h-4" />
                              <span className="hidden sm:inline">Correct</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400">
                              <XCircle className="w-4 h-4" />
                              <span className="hidden sm:inline">Incorrect</span>
                            </span>
                          )}
                          <ChevronDown
                            className={`w-4 h-4 text-techGray transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      {isOpen && (
                        <div className="p-4 pt-1 border-t border-deepIndigo/60 space-y-3 bg-midnight/40 text-xs sm:text-sm animate-fadeIn">
                          <div className="space-y-1.5 pt-2">
                            <div className="flex items-start gap-2">
                              <span className="font-bold text-techGray shrink-0 w-28">
                                Your answer:
                              </span>
                              <span
                                className={
                                  isCorrect
                                    ? 'text-emerald-300 font-medium'
                                    : 'text-rose-300 font-medium'
                                }
                              >
                                {userAns !== null && userAns !== undefined
                                  ? q.options[userAns]
                                  : 'Not answered'}
                              </span>
                            </div>
                            {!isCorrect && (
                              <div className="flex items-start gap-2">
                                <span className="font-bold text-techGray shrink-0 w-28">
                                  Correct answer:
                                </span>
                                <span className="text-emerald-400 font-semibold">
                                  {q.options[q.answerIndex]}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="p-3 rounded-xl bg-surfaceRaised/50 border border-deepIndigo/60 space-y-1">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-techGray">
                              Explanation
                            </span>
                            <p className="text-slate-200 leading-relaxed font-normal">
                              {q.explanation}
                            </p>
                          </div>

                          <div className="flex justify-end pt-1">
                            <button
                              onClick={() => setReviewQuestionIndex(idx)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-cyberBlue hover:underline"
                            >
                              <span>Open in full question review</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ACTIVE QUESTION SCREEN
  return (
    <div className="w-full flex flex-col justify-between space-y-6">
      {/* Top Header & Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-techGray hover:text-cyberBlue transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="font-bold text-white text-xs sm:text-sm">
              Question {currentIndex + 1} of {totalQuestions} · {answeredCount} answered
            </span>

            {/* Restart Quiz button */}
            <button
              onClick={handleRestartQuiz}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surfaceRaised/60 hover:bg-rose-500/10 border border-deepIndigo hover:border-rose-500/40 text-techGray hover:text-rose-400 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
              title="Restart quiz (discard current attempt)"
              aria-label="Restart quiz"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>

            {/* Help "?" Button in Quiz Header */}
            <button
              ref={helpBtnRef}
              onClick={handleOpenGuide}
              className="p-1.5 rounded-lg bg-surfaceRaised/60 hover:bg-surfaceRaised border border-deepIndigo hover:border-cyberBlue/60 text-techGray hover:text-cyberBlue transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
              title="Quiz guide"
              aria-label="Before you start guide"
            >
              <HelpCircle className="w-4 h-4 text-cyberBlue" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 rounded-full bg-surfaceRaised overflow-hidden border border-deepIndigo/60">
          <div
            className="h-full bg-gradient-to-r from-royalBlue via-cyberBlue to-purple-500 transition-all duration-300 rounded-full shadow-glow"
            style={{ width: `${answeredPercent}%` }}
          />
        </div>
      </div>

      {/* Main Wide Card with Right-hand Dot Grid on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Center Area: Question & Options */}
        <div className="lg:col-span-8 xl:col-span-9 p-6 sm:p-8 lg:p-10 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
                Question {currentIndex + 1}
              </span>
              <span className="text-xs font-semibold text-techGray">
                Score: {score} of {currentIndex + (isAnswered ? 1 : 0)}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white leading-snug">
              {currentQuestion.prompt}
            </h2>
          </div>

          {/* Options List */}
          <div className="space-y-3.5">
            {currentQuestion.options.map((optionText, optIdx) => {
              const isCorrectOption = optIdx === currentQuestion.answerIndex;
              const isChosenOption = optIdx === selectedOption;

              let optionStyle =
                'bg-midnight/70 border-deepIndigo hover:border-cyberBlue/60 hover:bg-surfaceRaised text-white cursor-pointer active:scale-[0.99]';
              let badgeStyle = 'bg-surfaceRaised text-techGray border-deepIndigo';

              if (isAnswered) {
                if (isCorrectOption) {
                  optionStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-100 shadow-glow';
                  badgeStyle = 'bg-emerald-500 text-midnight font-bold border-emerald-400';
                } else if (isChosenOption) {
                  optionStyle = 'bg-rose-500/20 border-rose-500 text-rose-100 shadow-glow';
                  badgeStyle = 'bg-rose-500 text-white font-bold border-rose-400';
                } else {
                  optionStyle = 'opacity-35 border-transparent bg-midnight/30 text-techGray cursor-default';
                  badgeStyle = 'bg-midnight/60 text-techGray/60 border-transparent';
                }
              }

              return (
                <button
                  key={optIdx}
                  onClick={() => handleSelectOption(optIdx)}
                  disabled={isAnswered}
                  className={`w-full p-5 sm:p-6 rounded-2xl border text-left transition-all duration-150 flex items-start justify-between gap-4 min-h-[64px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${optionStyle}`}
                >
                  <div className="flex items-start gap-4 flex-1">
                    <span
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center text-xs font-black shrink-0 mt-0.5 transition-colors ${badgeStyle}`}
                    >
                      {optionLetters[optIdx] || optIdx + 1}
                    </span>
                    <span className="text-base sm:text-lg font-medium leading-relaxed">
                      {optionText}
                    </span>
                  </div>

                  {/* Multi-sensory icons */}
                  {isAnswered && (
                    <div className="shrink-0 mt-1">
                      {isCorrectOption ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-400 drop-shadow-sm" />
                      ) : isChosenOption ? (
                        <XCircle className="w-6 h-6 text-rose-400 drop-shadow-sm" />
                      ) : null}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Feedback & Explanation */}
          {isAnswered && (
            <div className="p-5 sm:p-6 rounded-2xl bg-midnight/90 border border-deepIndigo space-y-3 animate-fadeIn">
              <div className="flex items-center gap-2.5">
                {selectedOption === currentQuestion.answerIndex ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-extrabold uppercase tracking-wider">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Correct</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/40 text-xs font-extrabold uppercase tracking-wider">
                    <XCircle className="w-4 h-4" />
                    <span>Incorrect</span>
                  </div>
                )}
                <span className="text-xs font-bold uppercase tracking-wider text-techGray">
                  Explanation
                </span>
              </div>

              <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-normal">
                {currentQuestion.explanation}
              </p>
            </div>
          )}

          {/* Action Row */}
          <div className="pt-4 flex items-center justify-end border-t border-deepIndigo/80">
            {isAnswered && (
              <button
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl text-sm font-bold bg-royalBlue hover:bg-blue-600 text-white border border-cyberBlue/40 shadow-glow hover:shadow-glow-lg transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
              >
                <span>{currentIndex < totalQuestions - 1 ? 'Next Question' : 'See Results'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right-Hand Desktop Panel: 10 Question Status Dots */}
        <div className="hidden lg:block lg:col-span-4 xl:col-span-3 p-6 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-5 sticky top-6">
          <div className="flex items-center justify-between pb-3 border-b border-deepIndigo/80">
            <span className="text-xs font-bold uppercase tracking-wider text-techGray">
              Questions ({totalQuestions})
            </span>
            <span className="text-xs font-bold text-cyberBlue">Score: {score}</span>
          </div>

          <div className="grid grid-cols-5 gap-2.5">
            {questions.map((q, idx) => {
              const state = answersState[idx];
              const isCurrent = idx === currentIndex;

              let dotStyle = 'bg-midnight text-techGray border-deepIndigo';
              if (state?.answered) {
                if (state.isCorrect) {
                  dotStyle = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-glow';
                } else {
                  dotStyle = 'bg-rose-500/20 text-rose-400 border-rose-500/50';
                }
              } else if (isCurrent) {
                dotStyle = 'bg-cyberBlue text-midnight font-black border-cyberBlue shadow-glow scale-105';
              }

              return (
                <div
                  key={q.id}
                  className={`h-11 rounded-xl border flex flex-col items-center justify-center text-xs font-bold transition-all ${dotStyle}`}
                  title={`Question ${idx + 1}`}
                >
                  <span>{idx + 1}</span>
                  {state?.answered && (
                    <span className="text-xs leading-none mt-0.5">
                      {state.isCorrect ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-rose-400" />
                      )}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-deepIndigo/60 space-y-2 text-xs text-techGray">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-md bg-emerald-500/20 border border-emerald-500/50" />
              <span>Correct Answer</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-md bg-rose-500/20 border border-rose-500/50" />
              <span>Incorrect Answer</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-md bg-cyberBlue" />
              <span>Active Question</span>
            </div>
          </div>
        </div>
      </div>

      {/* FIRST-TIME / HELP GUIDE MODAL */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-guide-title"
        >
          <div
            ref={guideModalRef}
            className="relative w-full max-w-lg bg-surface border border-deepIndigo rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-white"
          >
            {/* Close Button */}
            <button
              onClick={handleDismissGuide}
              className="absolute top-5 right-5 p-2 rounded-xl text-techGray hover:text-white hover:bg-surfaceRaised transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
              aria-label="Close guide"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Title */}
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
                {lessonContent.meta.title} · Quiz Challenge
              </span>
              <h2 id="quiz-guide-title" className="text-2xl font-black text-white">
                Before you start
              </h2>
            </div>

            {/* Content List */}
            <ul className="space-y-3.5 text-sm sm:text-base text-slate-200">
              <li className="flex items-start gap-3">
                <span className="w-2 h-2 rounded-full bg-cyberBlue mt-2 shrink-0 shadow-glow" />
                <span>
                  <strong>{totalQuestions} questions</strong>, presented one at a time.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-2 h-2 rounded-full bg-cyberBlue mt-2 shrink-0 shadow-glow" />
                <span>
                  Pick an option to see <strong>instant feedback</strong> and an explanation. The
                  answer locks immediately.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-2 h-2 rounded-full bg-cyberBlue mt-2 shrink-0 shadow-glow" />
                <span>
                  Use <strong>Next</strong> after each question. The final question displays{' '}
                  <strong>See Results</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-2 h-2 rounded-full bg-cyberBlue mt-2 shrink-0 shadow-glow" />
                <span>
                  <strong>No timer.</strong> Your best score is saved locally on this device.
                </span>
              </li>
              {/* Desktop-only Keyboard Shortcuts Hint */}
              <li className="hide-on-touch flex items-start gap-3 p-3.5 rounded-2xl bg-midnight/70 border border-deepIndigo/80 text-xs sm:text-sm text-slate-200">
                <span className="text-cyberBlue font-bold shrink-0">Desktop tip:</span>
                <span>
                  Press keys{' '}
                  <kbd className="px-1.5 py-0.5 bg-surfaceRaised rounded border border-deepIndigo font-mono text-white">
                    A
                  </kbd>
                  –
                  <kbd className="px-1.5 py-0.5 bg-surfaceRaised rounded border border-deepIndigo font-mono text-white">
                    D
                  </kbd>{' '}
                  or{' '}
                  <kbd className="px-1.5 py-0.5 bg-surfaceRaised rounded border border-deepIndigo font-mono text-white">
                    1
                  </kbd>
                  –
                  <kbd className="px-1.5 py-0.5 bg-surfaceRaised rounded border border-deepIndigo font-mono text-white">
                    4
                  </kbd>{' '}
                  to choose an answer, and{' '}
                  <kbd className="px-1.5 py-0.5 bg-surfaceRaised rounded border border-deepIndigo font-mono text-white">
                    Enter
                  </kbd>{' '}
                  for Next.
                </span>
              </li>
            </ul>

            {/* Primary Dismiss Button */}
            <div className="pt-2">
              <button
                ref={startQuizBtnRef}
                onClick={handleDismissGuide}
                className="w-full py-3.5 px-6 rounded-xl bg-royalBlue hover:bg-blue-600 text-white font-bold text-sm tracking-wide shadow-glow hover:shadow-glow-lg transition-all active:scale-95 border border-cyberBlue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
              >
                Start Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
