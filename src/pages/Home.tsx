import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, HelpCircle, Terminal, Play, ArrowRight, Award, CheckCircle2, Lock } from 'lucide-react';
import { ProgressRing } from '../components/ProgressRing';
import { getProgress } from '../utils/progress';
import { getQuizState } from '../utils/storage';
import { checkCertificateEligibility } from '../utils/constants';
import lessonContent from '../content/lesson.json';
import quizContent from '../content/quiz.json';
import labContent from '../content/lab.json';

export const Home: React.FC = () => {
  const [prog, setProg] = useState(getProgress());
  const [quizState, setQuizState] = useState(() => getQuizState());

  useEffect(() => {
    document.title = 'iCloudNet';
    const refresh = () => {
      setProg(getProgress());
      setQuizState(getQuizState());
    };
    refresh();

    window.addEventListener('vn_progress_changed', refresh);
    window.addEventListener('vn_quiz_state_changed', refresh);
    window.addEventListener('storage', refresh);
    const quizCtaText = quizState.attempt
    ? `Continue quiz (Q${quizState.attempt.index + 1} of 10)`
    : prog.quizCompleted
    ? 'View results'
    : 'Start quiz';

  return () => {
      window.removeEventListener('vn_progress_changed', refresh);
      window.removeEventListener('vn_quiz_state_changed', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const totalLessons = lessonContent.sections.length; // 8
  const totalLabSteps = labContent.steps.length; // 3
  const totalQuizQuestions = quizContent.questions.length; // 10

  const currentSectionNumber = prog.lastSection || 1;
  const currentSection = lessonContent.sections.find(s => s.id === currentSectionNumber) || lessonContent.sections[0];

  // Button label: "Start Lesson" when lessonDone is empty and lastSection is 1, otherwise "Resume"
  const isNewLesson = prog.lessonDone.length === 0 && currentSectionNumber === 1;
  const ctaButtonText = isNewLesson ? 'Start Lesson' : `Resume: Section ${currentSectionNumber}`;

  const lessonPercent = Math.round(prog.lessonPct * 100);
  const labPercent = Math.round(prog.labPct * 100);

  const eligibility = checkCertificateEligibility(prog);
  const isCertificateUnlocked = eligibility.eligible;

  const quizCtaText = quizState.attempt
    ? `Continue quiz (Q${quizState.attempt.index + 1} of 10)`
    : prog.quizCompleted
    ? 'View results'
    : 'Start quiz';

  return (
    <div className="w-full flex flex-col justify-between space-y-8 lg:space-y-10">
      {/* Full-width Desktop Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-surface border border-deepIndigo p-6 sm:p-8 lg:p-12 shadow-card backdrop-blur-xl w-full">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-cyberBlue/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-primary/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex-1 text-center lg:text-left space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
              Virtual <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyberBlue via-blue-400 to-indigo-300">Networking</span>
            </h1>
            <p className="text-techGray text-base sm:text-lg max-w-3xl font-normal leading-relaxed">
              Explore virtual network adapters (vNICs), virtual switches, overlay encapsulation (VXLAN &amp; GENEVE), and Software-Defined Networking with distributed micro-segmentation.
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

          {/* Right Progress Ring with Caption: Lesson X/8 · Quiz done/not done · Lab Y/3 */}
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
                8 comprehensive sections with packet-flow diagrams and interactive hypervisor traffic-mode simulations.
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

        {/* Card 2: Quiz Challenge (NO percentage bar from score; Status chip + Best score text) */}
        <Link
          to="/quiz"
          className="group relative flex flex-col justify-between p-6 lg:p-8 rounded-3xl bg-surface border border-deepIndigo hover:border-cyberBlue/60 transition-all duration-200 hover:shadow-glow-lg hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
        >
          <div className="space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform shadow-glow">
              <HelpCircle className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white group-hover:text-cyberBlue transition-colors flex items-center justify-between">
                <span>Quiz Challenge</span>
                <span className="text-xs font-bold text-cyberBlue flex items-center gap-1">
                  <span>{quizCtaText}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </h2>
              <p className="text-techGray text-sm mt-2 leading-relaxed">
                10 targeted questions testing vNICs, standard vs. distributed vSwitches, and SDN plane separation.
              </p>
            </div>
          </div>

          {/* Status Chip & Best Score Text */}
          <div className="pt-6 mt-6 border-t border-deepIndigo/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                  prog.quizCompleted
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{prog.quizCompleted ? 'Completed' : 'Not attempted'}</span>
              </span>
            </div>

            <span className="text-xs font-bold text-techGray">
              {prog.quizCompleted ? `Best score: ${prog.quizBest}/${totalQuizQuestions}` : 'Best score: None'}
            </span>
          </div>
        </Link>

        {/* Card 3: Lab Guide */}
        <Link
          to="/lab"
          className="group relative flex flex-col justify-between p-6 lg:p-8 rounded-3xl bg-surface border border-deepIndigo hover:border-cyberBlue/60 transition-all duration-200 hover:shadow-glow-lg hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue"
        >
          <div className="space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform shadow-glow">
              <Terminal className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white group-hover:text-cyberBlue transition-colors flex items-center justify-between">
                <span>Lab Guide</span>
                <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all text-cyberBlue" />
              </h2>
              <p className="text-techGray text-sm mt-2 leading-relaxed">
                Hands-on Open vSwitch (OVS), VXLAN VNI 100 encapsulation, and OpenFlow east-west isolation rule demo.
              </p>
            </div>
          </div>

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
                  : 'Finish the lesson, quiz (>= 6/10) and lab to unlock'}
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

      {/* Clean Bottom Footer */}
      <footer className="pt-8 border-t border-deepIndigo/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-techGray">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white">iCloudNet</span>
          <span>•</span>
          <span>Class Challenge Project</span>
        </div>
        <div>
          Virtual Networking Interactive Learning Platform
        </div>
      </footer>
    </div>
  );
};
