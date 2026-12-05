import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, Download, Printer, Lock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { getProgress } from '../utils/progress';
import { STORAGE_EVENTS } from '../utils/storageKeys';
import {
  checkCertificateEligibility,
  PASS_SCORE,
  TOTAL_LESSONS,
  TOTAL_LAB_STEPS,
  TOTAL_QUIZ_QUESTIONS,
} from '../utils/constants';
import lessonContent from '../content/lesson.json';
import { APP_NAME } from '../config/brand';

// Regex allowing letters (including accented/Latin-1 Unicode), spaces, dots, hyphens, apostrophes
const NAME_REGEX = /^[A-Za-z\u00C0-\u024F\u1E00-\u1EFF\s.'-]+$/;

function validateName(raw: string): { valid: boolean; error: string | null } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'Please enter your name.' };
  }
  if (trimmed.length > 40) {
    return { valid: false, error: 'Name must be 40 characters or fewer.' };
  }
  if (!NAME_REGEX.test(trimmed)) {
    return { valid: false, error: 'Name can only contain letters, spaces, dots, hyphens, and apostrophes.' };
  }
  return { valid: true, error: null };
}

// Ensure Montserrat font weights are loaded before drawing canvas
async function ensureFontsLoaded(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
    try {
      await Promise.all([
        document.fonts.load('400 24px Montserrat'),
        document.fonts.load('500 24px Montserrat'),
        document.fonts.load('700 24px Montserrat'),
      ]);
    } catch (e) {
      console.warn('Canvas font loading fallback to system sans-serif', e);
    }
  }
}

export const Certificate: React.FC = () => {
  const [prog, setProg] = useState(getProgress());
  const [name, setName] = useState<string>('');
  const [touched, setTouched] = useState<boolean>(false);
  const [isRendering, setIsRendering] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    document.title = `Certificate — ${lessonContent.meta.title} · ${APP_NAME}`;
    const refresh = () => setProg(getProgress());
    refresh();
    window.addEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(STORAGE_EVENTS.PROGRESS_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const eligibility = checkCertificateEligibility(prog);
  const validation = validateName(name);
  const isNameValid = validation.valid;
  const showError = touched && !isNameValid && validation.error !== null;

  // Draw certificate on canvas (2000 x 1414 px, landscape A4 ratio)
  const drawCertificate = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsRendering(true);
    await ensureFontsLoaded();

    const W = 2000;
    const H = 1414;
    canvas.width = W;
    canvas.height = H;

    // 1. Background Fill: Deep Dark Brand Mesh
    const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 1200);
    bgGrad.addColorStop(0, '#14122F');
    bgGrad.addColorStop(1, '#0A0818');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle background mesh pattern
    ctx.save();
    ctx.strokeStyle = 'rgba(45, 42, 110, 0.25)';
    ctx.lineWidth = 1;
    for (let x = 80; x < W - 80; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, 80);
      ctx.lineTo(x, H - 80);
      ctx.stroke();
    }
    for (let y = 80; y < H - 80; y += 100) {
      ctx.beginPath();
      ctx.moveTo(80, y);
      ctx.lineTo(W - 80, y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Decorative Double Outer Borders
    // Outer border
    ctx.save();
    ctx.strokeStyle = '#2D2A6E';
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 60, W - 120, H - 120);

    // Inner thin accent border
    ctx.strokeStyle = 'rgba(30, 167, 240, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(76, 76, W - 152, H - 152);

    // Corner Accents (4 corners)
    const corners = [
      [76, 76, 1, 1],
      [W - 76, 76, -1, 1],
      [76, H - 76, 1, -1],
      [W - 76, H - 76, -1, -1],
    ];
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.strokeStyle = '#1EA7F0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * 45);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * 45, cy);
      ctx.stroke();

      // Corner diamond dot
      ctx.fillStyle = '#1EA7F0';
      ctx.beginPath();
      ctx.arc(cx + dx * 16, cy + dy * 16, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 3. Brand Logo (Stylized Cloud with Network Node Mesh)
    ctx.save();
    const logoX = W / 2;
    const logoY = 175;

    // Outer Logo Glow Halo
    const logoHalo = ctx.createRadialGradient(logoX, logoY, 10, logoX, logoY, 80);
    logoHalo.addColorStop(0, 'rgba(30, 167, 240, 0.25)');
    logoHalo.addColorStop(1, 'rgba(30, 167, 240, 0)');
    ctx.fillStyle = logoHalo;
    ctx.beginPath();
    ctx.arc(logoX, logoY, 80, 0, Math.PI * 2);
    ctx.fill();

    // Cloud Body Path
    ctx.save();
    ctx.translate(logoX - 55, logoY - 45);
    ctx.scale(0.22, 0.22);
    const cloudGrad = ctx.createLinearGradient(64, 90, 448, 360);
    cloudGrad.addColorStop(0, '#1EA7F0');
    cloudGrad.addColorStop(0.6, '#2B5FD0');
    cloudGrad.addColorStop(1, '#2D2A6E');
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    // Cloud silhouette matching BrandLogo
    ctx.moveTo(180, 340);
    ctx.lineTo(370, 340);
    ctx.arcTo(430, 340, 430, 280, 60);
    ctx.arcTo(430, 225, 370, 225, 60);
    ctx.arcTo(395, 130, 315, 130, 75);
    ctx.arcTo(230, 130, 170, 185, 80);
    ctx.arcTo(135, 185, 135, 305, 65);
    ctx.arcTo(135, 340, 180, 340, 55);
    ctx.closePath();
    ctx.fill();

    // Inner network nodes on cloud
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(180, 260);
    ctx.lineTo(230, 200);
    ctx.lineTo(295, 180);
    ctx.lineTo(365, 230);
    ctx.lineTo(315, 290);
    ctx.lineTo(230, 200);
    ctx.moveTo(180, 260);
    ctx.lineTo(250, 300);
    ctx.lineTo(315, 290);
    ctx.stroke();

    const nodeCoords = [
      [180, 260], [230, 200], [295, 180], [365, 230], [315, 290], [250, 300]
    ];
    ctx.fillStyle = '#38BDF8';
    nodeCoords.forEach(([nx, ny]) => {
      ctx.beginPath();
      ctx.arc(nx, ny, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Base Stand
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(240, 340, 32, 50);
    ctx.fillRect(160, 390, 192, 24);
    ctx.restore();
    ctx.restore();

    // Brand Label
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 32px Montserrat, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(APP_NAME, W / 2, 275);
    ctx.restore();

    // 4. Certificate Title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 48px Montserrat, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.letterSpacing = '2px';
    ctx.fillText('CERTIFICATE OF COMPLETION', W / 2, 360);

    // Accent line under title
    const lineGrad = ctx.createLinearGradient(W / 2 - 200, 395, W / 2 + 200, 395);
    lineGrad.addColorStop(0, 'rgba(30, 167, 240, 0)');
    lineGrad.addColorStop(0.5, '#1EA7F0');
    lineGrad.addColorStop(1, 'rgba(30, 167, 240, 0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 200, 400);
    ctx.lineTo(W / 2 + 200, 400);
    ctx.stroke();

    // "This certifies that"
    ctx.font = '400 28px Montserrat, sans-serif';
    ctx.fillStyle = '#A0A5AE';
    ctx.fillText('This certifies that', W / 2, 475);
    ctx.restore();

    // 5. Learner's Name (Auto-shrink to fit width up to 1400px, fallback to ellipsis)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const displayName = (name.trim() || 'Learner Name').slice(0, 40);
    const maxNameWidth = 1400;

    let fontSize = 76;
    const minFontSize = 34;
    ctx.font = `700 ${fontSize}px Montserrat, sans-serif`;

    while (fontSize > minFontSize && ctx.measureText(displayName).width > maxNameWidth) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px Montserrat, sans-serif`;
    }

    let fittedName = displayName;
    if (ctx.measureText(fittedName).width > maxNameWidth) {
      while (fittedName.length > 0 && ctx.measureText(fittedName + '…').width > maxNameWidth) {
        fittedName = fittedName.slice(0, -1);
      }
      fittedName += '…';
    }

    // Name glow and text
    ctx.shadowColor = 'rgba(30, 167, 240, 0.4)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#38BDF8';
    ctx.fillText(fittedName, W / 2, 580);
    ctx.shadowBlur = 0;

    // Rule below name
    ctx.strokeStyle = '#2D2A6E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 400, 640);
    ctx.lineTo(W / 2 + 400, 640);
    ctx.stroke();
    ctx.restore();

    // 6. Module & Course Info
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '400 26px Montserrat, sans-serif';
    ctx.fillStyle = '#A0A5AE';
    ctx.fillText('has completed the self-paced module', W / 2, 715);

    // Module Title from lesson.json meta
    ctx.font = '700 52px Montserrat, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(lessonContent.meta.title, W / 2, 785);
    ctx.restore();

    // 7. Verified Metrics Badge Box: "Lesson X/N · Quiz {quizBest}/M · Lab Y/K"
    ctx.save();
    const quizScoreText = prog.quizBest !== null ? `${prog.quizBest}/${TOTAL_QUIZ_QUESTIONS}` : `${PASS_SCORE}/${TOTAL_QUIZ_QUESTIONS}`;
    const metricsText = `Lesson ${TOTAL_LESSONS}/${TOTAL_LESSONS}  ·  Quiz ${quizScoreText}  ·  Lab ${TOTAL_LAB_STEPS}/${TOTAL_LAB_STEPS}`;

    ctx.font = '600 24px Montserrat, sans-serif';
    const textWidth = ctx.measureText(metricsText).width;
    const badgeW = textWidth + 70;
    const badgeH = 56;
    const badgeX = W / 2 - badgeW / 2;
    const badgeY = 880;

    // Badge background
    ctx.fillStyle = '#14122F';
    ctx.strokeStyle = '#2B5FD0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 16);
    ctx.fill();
    ctx.stroke();

    // Badge text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E0F2FE';
    ctx.fillText(metricsText, W / 2, badgeY + badgeH / 2);
    ctx.restore();

    // 8. Device Date
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const currentDate = new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    ctx.font = '500 22px Montserrat, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(currentDate, W / 2, 1025);
    ctx.restore();

    // 9. Standard Footer Disclaimer
    // "Self-paced learning module completion. Issued on this device."
    // Strictly NO certificate ID, NO person's signature, NO accreditation claim
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '400 18px Montserrat, sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.fillText('Self-paced learning module completion. Issued on this device.', W / 2, 1260);
    ctx.restore();

    setIsRendering(false);
  }, [name, prog.quizBest]);

  // Debounced draw on name change and initial mount
  useEffect(() => {
    if (!eligibility.eligible) return;
    const timer = setTimeout(() => {
      drawCertificate();
    }, 150);
    return () => clearTimeout(timer);
  }, [name, eligibility.eligible, drawCertificate]);

  // Download PNG Handler
  const handleDownload = () => {
    if (!canvasRef.current || !isNameValid) return;
    const canvas = canvasRef.current;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const slug = name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '') || 'learner';
      const moduleSlug = lessonContent.meta.title
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '') || 'Module';
      const brandSlug = APP_NAME.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '') || 'App';
      const a = document.createElement('a');
      a.href = url;
      a.download = `${brandSlug}-${moduleSlug}-Certificate-${slug}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  // Print / Save as PDF Handler
  const handlePrint = () => {
    if (!isNameValid) return;
    window.print();
  };

  // LOCKED STATE: If requirements are not met
  if (!eligibility.eligible) {
    return (
      <div className="w-full max-w-3xl mx-auto py-6 sm:py-10 space-y-6">
        <div className="p-6 sm:p-10 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-midnight/80 border border-deepIndigo flex items-center justify-center text-techGray shrink-0 shadow-inner">
              <Lock className="w-7 h-7 text-techGray" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
                Certificate Locked
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Module Completion Required
              </h1>
            </div>
          </div>

          <p className="text-techGray text-sm sm:text-base leading-relaxed">
            Finish all three modules with a passing grade to unlock and generate your official {APP_NAME} Certificate of Completion.
          </p>

          {/* Module Requirements Checklist */}
          <div className="pt-5 border-t border-deepIndigo/80 space-y-3.5">
            <span className="text-xs font-bold uppercase tracking-wider text-techGray block">
              Required Prerequisites
            </span>

            {/* 1. Lesson Requirement */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-midnight/70 border border-deepIndigo gap-3">
              <div className="flex items-start gap-3.5">
                {eligibility.lessonPassed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Lesson Reading</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                      eligibility.lessonPassed
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    }`}>
                      {eligibility.lessonPassed ? 'Done' : 'Not done'}
                    </span>
                  </div>
                  <span className="text-xs text-techGray mt-0.5 block">
                    Completed {eligibility.lessonDoneCount} of {eligibility.lessonRequired} sections
                  </span>
                </div>
              </div>
              <Link
                to={`/lesson/${prog.lastSection || 1}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-cyberBlue bg-surfaceRaised hover:bg-surfaceRaised/80 border border-deepIndigo hover:border-cyberBlue/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue self-start sm:self-auto"
              >
                <span>Go to Lesson</span>
                <span>→</span>
              </Link>
            </div>

            {/* 2. Quiz Requirement */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-midnight/70 border border-deepIndigo gap-3">
              <div className="flex items-start gap-3.5">
                {eligibility.quizPassed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Quiz Challenge</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                      eligibility.quizPassed
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    }`}>
                      {eligibility.quizPassed ? 'Done' : 'Not done'}
                    </span>
                  </div>
                  <span className="text-xs text-techGray mt-0.5 block">
                    Quiz: best {eligibility.quizScore !== null ? `${eligibility.quizScore}/${TOTAL_QUIZ_QUESTIONS}` : 'not attempted'}, need {PASS_SCORE}/{TOTAL_QUIZ_QUESTIONS}
                  </span>
                </div>
              </div>
              <Link
                to="/quiz"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-cyberBlue bg-surfaceRaised hover:bg-surfaceRaised/80 border border-deepIndigo hover:border-cyberBlue/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue self-start sm:self-auto"
              >
                <span>Go to Quiz</span>
                <span>→</span>
              </Link>
            </div>

            {/* 3. Lab Requirement */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-midnight/70 border border-deepIndigo gap-3">
              <div className="flex items-start gap-3.5">
                {eligibility.labPassed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">Lab Activity</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                      eligibility.labPassed
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    }`}>
                      {eligibility.labPassed ? 'Done' : 'Not done'}
                    </span>
                  </div>
                  <span className="text-xs text-techGray mt-0.5 block">
                    Completed {eligibility.labDoneCount} of {eligibility.labRequired} steps
                  </span>
                </div>
              </div>
              <Link
                to="/lab"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-cyberBlue bg-surfaceRaised hover:bg-surfaceRaised/80 border border-deepIndigo hover:border-cyberBlue/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue self-start sm:self-auto"
              >
                <span>Go to Lab</span>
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

  // UNLOCKED STATE: Certificate generation form + live preview
  return (
    <div className="w-full max-w-5xl mx-auto py-6 space-y-8">
      {/* Top Header */}
      <div className="space-y-2 no-print">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-techGray hover:text-cyberBlue transition-colors font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue rounded"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Dashboard</span>
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-glow">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Module Completed
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Certificate of Completion
            </h1>
          </div>
        </div>
      </div>

      {/* Input Controls Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-deepIndigo shadow-card space-y-6 no-print">
        <div className="space-y-2">
          <label
            htmlFor="certificate-name-input"
            className="block text-sm font-bold text-white tracking-wide"
          >
            Name on certificate
          </label>
          <div className="relative">
            <input
              id="certificate-name-input"
              type="text"
              value={name}
              maxLength={40}
              placeholder="e.g. Alex Morgan"
              onChange={(e) => {
                setName(e.target.value);
                if (!touched) setTouched(true);
              }}
              onBlur={() => setTouched(true)}
              className={`w-full px-4 py-3.5 rounded-2xl bg-midnight/90 border text-white text-base focus-visible:outline-none focus-visible:ring-2 transition-all ${
                showError
                  ? 'border-rose-500 focus-visible:ring-rose-500'
                  : 'border-deepIndigo focus-visible:border-cyberBlue focus-visible:ring-cyberBlue'
              }`}
              aria-invalid={showError}
              aria-describedby={showError ? 'name-error-msg' : undefined}
            />
            <span className="absolute right-4 top-3.5 text-xs text-techGray pointer-events-none">
              {name.length}/40
            </span>
          </div>

          {/* Inline Validation Error */}
          {showError && (
            <p
              id="name-error-msg"
              className="text-xs text-rose-400 flex items-center gap-1.5 font-semibold mt-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{validation.error}</span>
            </p>
          )}

          <p className="text-xs text-techGray">
            Enter your preferred name (letters, spaces, dots, hyphens, and apostrophes allowed). The name is not saved or tracked.
          </p>
        </div>

        {/* Action Buttons: Disabled until name is valid */}
        <div className="pt-4 border-t border-deepIndigo/80 flex flex-wrap items-center gap-3.5">
          <button
            onClick={handleDownload}
            disabled={!isNameValid}
            className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
              isNameValid
                ? 'bg-royalBlue hover:bg-blue-600 text-white shadow-glow hover:shadow-glow-lg border border-cyberBlue/40 active:scale-95'
                : 'opacity-40 cursor-not-allowed bg-midnight text-techGray border border-deepIndigo/40'
            }`}
            title={!isNameValid ? 'Enter a valid name to download' : 'Download certificate as high-resolution PNG'}
          >
            <Download className="w-4 h-4 text-cyberBlue" />
            <span>Download PNG</span>
          </button>

          <button
            onClick={handlePrint}
            disabled={!isNameValid}
            className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue ${
              isNameValid
                ? 'bg-surfaceRaised hover:bg-surfaceRaised/80 text-white border border-deepIndigo hover:border-cyberBlue/40 active:scale-95'
                : 'opacity-40 cursor-not-allowed bg-midnight text-techGray border border-deepIndigo/40'
            }`}
            title={!isNameValid ? 'Enter a valid name to print' : 'Print certificate or save as PDF'}
          >
            <Printer className="w-4 h-4 text-techGray" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Live Preview of the Certificate */}
      <div className="space-y-3 no-print">
        <div className="flex items-center justify-between text-xs text-techGray font-semibold uppercase tracking-wider">
          <span>Live Certificate Preview</span>
          {isRendering && <span className="text-cyberBlue">Rendering...</span>}
        </div>

        {/* Responsive Container: Canvas scales seamlessly to container with CSS, no mobile overflow */}
        <div className="w-full overflow-hidden rounded-3xl border border-deepIndigo bg-midnight/90 shadow-2xl p-2 sm:p-4">
          <canvas
            ref={canvasRef}
            className="w-full h-auto max-w-full rounded-2xl block aspect-[2000/1414] select-none"
            aria-label="Certificate Preview Canvas"
          />
        </div>
      </div>

      {/* Dedicated Print Container (Visible only when window.print() is executed) */}
      <div className="certificate-print-container hidden print:flex">
        {/* The canvas is rendered directly during print */}
      </div>
    </div>
  );
};
