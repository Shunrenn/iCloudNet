import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, HelpCircle, Terminal, Play, ArrowRight, Award, CheckCircle2, Lock, Smartphone, Globe } from 'lucide-react';
import { ProgressRing } from '../components/ProgressRing';
import { InstallButton } from '../components/InstallButton';
import { ApkDownloadButton } from '../components/ApkDownloadButton';
import { getProgress } from '../utils/progress';
import { getQuizState } from '../utils/storage';
import { STORAGE_EVENTS } from '../utils/storageKeys';
import {
  checkCertificateEligibility,
  isQuizUnlocked,
  isLabUnlocked,
  PASS_SCORE,
  LAB_UNLOCK_SCORE,
} from '../utils/constants';
import { APP_NAME } from '../config/brand';
import lessonContent from '../content/lesson.json';
import quizContent from '../content/quiz.json';
import labContent from '../content/lab.json';

export const Home: React.FC = () => {
  const [prog, setProg] = useState(getProgress());
  const [quizState, setQuizState] = useState(() => getQuizState());

  useEffect(() => {
    document.title = `${lessonContent.meta.title} — ${APP_NAME}`;
    const refresh = () => {
      setProg(getProgress());
      setQuizState(getQuizState());
    };
    refresh();

    window.addEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
    window.addEventListener(STORAGE_EVENTS.QUIZ_STATE_CHANGED, refresh);
    window.addEventListener('storage', refresh);

    return () => {
      window.removeEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
      window.removeEventListener(STORAGE_EVENTS.QUIZ_STATE_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const totalLessons = lessonContent.sections.length;
  const totalLabSteps = labContent.steps.length;
  const totalQuizQuestions = quizContent.questions.length;

  const currentSectionNumber = prog.lastSection || 1;
  const currentSection = lessonContent.sections.find(s => s.id === currentSectionNumber) || lessonContent.sections[0];

  // Button label: "Start Lesson" when lessonDone is empty and lastSection is 1, otherwise "Resume"
  const isNewLesson = prog.lessonDone.length === 0 && currentSectionNumber === 1;
  const ctaButtonText = isNewLesson ? 'Start Lesson' : `Resume: Section ${currentSectionNumber}`;

  const lessonPercent = Math.round(prog.lessonPct * 100);
  const labPercent = Math.round(prog.labPct * 100);

  const quizUnlocked = isQuizUnlocked(prog);
  const labUnlocked = isLabUnlocked(prog);
  const eligibility = checkCertificateEligibility(prog);
  const isCertificateUnlocked = eligibility.eligible;

  const quizCtaText = !quizUnlocked
    ? 'Locked'
    : quizState.attempt
    ? `Continue quiz (Q${quizState.attempt.index + 1} of ${totalQuizQuestions})`
    : prog.quizCompleted
    ? 'View results'
    : 'Start quiz';

  const { title: moduleTitle, course, institution, tagline } = lessonContent.meta;
  const colonIdx = moduleTitle.indexOf(':');
  const titleLead = colonIdx !== -1 ? moduleTitle.slice(0, colonIdx + 1) : moduleTitle;
  const titleAccent = colonIdx !== -1 ? moduleTitle.slice(colonIdx + 1).trim() : '';

  return (
    <div className="w-full flex flex-col justify-between space-y-8 lg:space-y-10">
      {/* Full-width Desktop Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-surface border border-deepIndigo p-6 sm:p-8 lg:p-12 shadow-card backdrop-blur-xl w-full">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-cyberBlue/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-primary/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex-1 text-center lg:text-left space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyberBlue/10 border border-cyberBlue/30 text-xs font-bold text-cyberBlue">
              <span>{course}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
              {titleLead}{' '}
              {titleAccent && (
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyberBlue via-blue-400 to-indigo-300">
                  {titleAccent}
                </span>
              )}
            </h1>
            <p className="text-techGray text-base sm:text-lg max-w-3xl font-normal leading-relaxed">
              {tagline}
            </p>

            {/* Start / Resume Primary CTA */}
            <div className="pt-3 flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <Link
                to={`/lesson/${currentSectionNumber}`}
                className="inline-flex items-center gap-3 px-7 py-3.5 rounded-xl bg-royalBlue hover:bg-blue-600 text-white font-bold text-base shadow-glow hover:shadow-glow-lg transition-all active:scale-95 border border-cyberBlue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue focus-visible:ring-offset-2 focus-visible:ring-offset-midnight"
              >
                <Play className="w-5 h-5 text-cyberBlue fill-cyberBlue" />
                <span>{ctaButtonText}</span>
                <ArrowRight className="w-5 h-5 ml-0.5 opacity-80" />
              </Link>
              <span className="text-sm text-techGray italic hidden sm:inline">
                Current topic: "{currentSection.title}"
              </span>
            </div>
          </div>

          {/* Right Progress Ring with Caption */}
          <div className="flex flex-col items-center bg-midnight/80 p-6 sm:p-7 rounded-3xl border border-deepIndigo shrink-0 shadow-inner">
            <ProgressRing
              percentage={prog.overallPct}
              caption={prog.caption}
              size={150}
              strokeWidth={12}
            />
          </div>
        </div>
      </div>

      {/* Four Cards in Responsive Grid Filling Content Width */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 lg:gap-8 w-full">
        {/* Card 1: Interactive Lesson */}
        <Link
          to={`/lesson/${currentSectionNumber}`}
          className="group relative flex flex-col justify-between p-6 lg:p-8 rounded-3xl bg-surface border border-deepIndigo hover:border-cyberBlue/60 transition-all duration-200 hover:shadow-glow-lg hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
        >
          <div className="space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-cyberBlue/15 border border-cyberBlue/30 flex items-center justify-center text-cyberBlue group-hover:scale-105 transition-transform shadow-glow">
              <BookOpen className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white group-hover:text-cyberBlue transition-colors flex items-center justify-between">
                <span>Lesson Reading</span>
                <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all text-cyberBlue" />
              </h2>
              <p className="text-techGray text-sm mt-2 leading-relaxed">
                {totalLessons} sections on capturing, reading, and filtering packets.
              </p>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-deepIndigo/80 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-cyberBlue flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {prog.lessonCount} of {totalLessons} sections
              </span>
              <span className="text-techGray">{lessonPercent}%</span>
            </div>
            {/* Visual Progress Bar */}
            <div className="w-full h-2 rounded-full bg-midnight/80 overflow-hidden border border-deepIndigo/60">
              <div
                className="h-full bg-gradient-to-r from-royalBlue to-cyberBlue rounded-full transition-all duration-500"
                style={{ width: `${lessonPercent}%` }}
              />
            </div>
          </div>
        </Link>

        {/* Card 2: Quiz Challenge (Locked until all lesson sections completed) */}
        <Link
          to="/quiz"
          className={`group relative flex flex-col justify-between p-6 lg:p-8 rounded-3xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
            quizUnlocked
              ? 'bg-surface border-deepIndigo hover:border-cyberBlue/60 hover:shadow-glow-lg hover:-translate-y-1'
              : 'bg-surface/50 border-deepIndigo/40 opacity-70 hover:opacity-90'
          }`}
        >
          <div className="space-y-5">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                quizUnlocked
                  ? 'bg-purple-500/15 border border-purple-500/30 text-purple-400 shadow-glow'
                  : 'bg-midnight/80 border border-deepIndigo/60 text-techGray'
              }`}
            >
              {quizUnlocked ? <HelpCircle className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white group-hover:text-cyberBlue transition-colors flex items-center justify-between gap-2">
                <span>Quiz Challenge</span>
                <span
                  className={`text-xs font-bold flex items-center gap-1 shrink-0 ${
                    quizUnlocked ? 'text-cyberBlue' : 'text-techGray'
                  }`}
                >
                  <span>{quizCtaText}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </h2>
              <p className="text-techGray text-sm mt-2 leading-relaxed">
                {quizUnlocked
                  ? `${totalQuizQuestions} questions covering packet analysis, the Wireshark interface, packet layers, flags, status codes, and display filters.`
                  : `Complete all ${totalLessons} sections of the Course Syllabus to unlock (${prog.lessonCount}/${totalLessons} done).`}
              </p>
            </div>
          </div>

          {/* Status Chip & Best Score Text */}
          <div className="pt-6 mt-6 border-t border-deepIndigo/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                  !quizUnlocked
                    ? 'bg-midnight text-techGray border-deepIndigo/60'
                    : prog.quizCompleted
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                }`}
              >
                {!quizUnlocked ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Locked</span>
                  </>
                ) : (
                  <>
                    <Award className="w-3.5 h-3.5" />
                    <span>{prog.quizCompleted ? 'Completed' : 'Not attempted'}</span>
                  </>
                )}
              </span>
            </div>

            <span className="text-xs font-bold text-techGray">
              {!quizUnlocked
                ? `${prog.lessonCount}/${totalLessons} sections`
                : prog.quizCompleted
                ? `Best score: ${prog.quizBest}/${totalQuizQuestions}`
                : 'Best score: None'}
            </span>
          </div>
        </Link>

        {/* Card 3: Lab Guide (Locked until Course Syllabus done and Quiz >= 7/10) */}
        <Link
          to="/lab"
          className={`group relative flex flex-col justify-between p-6 lg:p-8 rounded-3xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
            labUnlocked
              ? 'bg-surface border-deepIndigo hover:border-cyberBlue/60 hover:shadow-glow-lg hover:-translate-y-1'
              : 'bg-surface/50 border-deepIndigo/40 opacity-70 hover:opacity-90'
          }`}
        >
          <div className="space-y-5">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                labUnlocked
                  ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shadow-glow'
                  : 'bg-midnight/80 border border-deepIndigo/60 text-techGray'
              }`}
            >
              {labUnlocked ? <Terminal className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white group-hover:text-cyberBlue transition-colors flex items-center justify-between gap-2">
                <span>Lab Guide</span>
                {labUnlocked ? (
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all text-cyberBlue" />
                ) : (
                  <span className="text-xs font-bold text-techGray flex items-center gap-1 shrink-0">
                    <span>Locked</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </span>
                )}
              </h2>
              <p className="text-techGray text-sm mt-2 leading-relaxed">
                {labUnlocked
                  ? `${totalLabSteps} hands-on modules to capture HTTP traffic, apply display filters, inspect layers, and reconstruct a TCP stream.`
                  : `Score at least ${LAB_UNLOCK_SCORE}/${totalQuizQuestions} on the Quiz Challenge to unlock.`}
              </p>
            </div>
          </div>

          {labUnlocked ? (
            <div className="pt-6 mt-6 border-t border-deepIndigo/80 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {prog.labCount} of {totalLabSteps} steps done
                </span>
                <span className="text-techGray">{labPercent}%</span>
              </div>
              {/* Visual Progress Bar */}
              <div className="w-full h-2 rounded-full bg-midnight/80 overflow-hidden border border-deepIndigo/60">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-cyberBlue rounded-full transition-all duration-500"
                  style={{ width: `${labPercent}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="pt-6 mt-6 border-t border-deepIndigo/80 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border bg-midnight text-techGray border-deepIndigo/60">
                <Lock className="w-3.5 h-3.5" />
                <span>Locked</span>
              </span>
              <span className="text-xs font-bold text-techGray">
                Need {LAB_UNLOCK_SCORE}/{totalQuizQuestions} quiz
              </span>
            </div>
          )}
        </Link>

        {/* Card 4: Certificate of Completion */}
        <Link
          to="/certificate"
          className={`group relative flex flex-col justify-between p-6 lg:p-8 rounded-3xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
            isCertificateUnlocked
              ? 'bg-surface border-deepIndigo hover:border-amber-400/60 hover:shadow-glow-lg hover:-translate-y-1'
              : 'bg-surface/50 border-deepIndigo/40 opacity-70 hover:opacity-90'
          }`}
        >
          <div className="space-y-5">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                isCertificateUnlocked
                  ? 'bg-amber-500/15 border border-amber-500/30 text-amber-400 shadow-glow'
                  : 'bg-midnight/80 border border-deepIndigo/60 text-techGray'
              }`}
            >
              {isCertificateUnlocked ? (
                <Award className="w-7 h-7" />
              ) : (
                <Lock className="w-7 h-7" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white group-hover:text-amber-300 transition-colors flex items-center justify-between">
                <span>Certificate</span>
                <span className={`text-xs font-bold flex items-center gap-1 ${
                  isCertificateUnlocked ? 'text-amber-400' : 'text-techGray'
                }`}>
                  <span>{isCertificateUnlocked ? 'Get your certificate' : 'Locked'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </h2>
              <p className="text-techGray text-sm mt-2 leading-relaxed">
                {isCertificateUnlocked
                  ? 'Your official completion credential is ready to preview, download, or print.'
                  : `Finish the lesson, quiz (>= ${PASS_SCORE}/${totalQuizQuestions}) and lab to unlock`}
              </p>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-deepIndigo/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                  isCertificateUnlocked
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-midnight text-techGray border-deepIndigo/60'
                }`}
              >
                {isCertificateUnlocked ? (
                  <>
                    <Award className="w-3.5 h-3.5" />
                    <span>Unlocked</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Locked</span>
                  </>
                )}
              </span>
            </div>

            <span className="text-xs font-bold text-techGray">
              {isCertificateUnlocked ? 'Ready to claim' : '3 prerequisites'}
            </span>
          </div>
        </Link>
      </div>

      {/* Get the App Card: PWA + Android APK side by side */}
      <section
        aria-labelledby="get-the-app-heading"
        className="p-6 sm:p-8 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-5 w-full"
      >
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-cyberBlue">
            Offline &amp; Mobile Access
          </span>
          <h2 id="get-the-app-heading" className="text-xl sm:text-2xl font-extrabold text-white">
            Get the app
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {/* Option 1: Install as web app (PWA) */}
          <div className="p-5 rounded-2xl bg-midnight/75 border border-deepIndigo flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Globe className="w-4 h-4 text-cyberBlue shrink-0" aria-hidden="true" />
                <h3>Install as web app (PWA)</h3>
              </div>
              <p className="text-xs sm:text-sm text-techGray leading-relaxed">
                Install directly from your browser for offline access on desktop or mobile.
              </p>
            </div>
            <div className="flex items-start">
              <InstallButton />
            </div>
          </div>

          {/* Option 2: Download Android app (APK) */}
          <div className="p-5 rounded-2xl bg-midnight/75 border border-deepIndigo flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <h3>Download Android app (APK)</h3>
              </div>
              <p className="text-xs sm:text-sm text-techGray leading-relaxed">
                Download the standalone Android package from Google Drive.
              </p>
            </div>
            <div className="flex items-start">
              <ApkDownloadButton showHelperText />
            </div>
          </div>
        </div>
      </section>

      {/* Clean Bottom Footer */}
      <footer className="pt-8 border-t border-deepIndigo/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-techGray">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white">{APP_NAME}</span>
          <span>•</span>
          <span>{course}</span>
        </div>
        <div>
          {institution}
        </div>
      </footer>
    </div>
  );
};
