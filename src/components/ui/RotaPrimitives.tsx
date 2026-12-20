import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Info,
  Loader2,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { RiskLevel, TimingVerdict } from '../../types/rota';
import { CRISIS_HELP_CONTENT } from '../../lib/crisis';

export function ImageWithFallback({
  src,
  alt,
  className = '',
  overlayClassName = 'bg-gradient-to-t from-[#070B14] via-[#070B14]/45 to-transparent',
}: {
  src: string;
  alt: string;
  className?: string;
  overlayClassName?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#0D1424] ${className}`}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F1B33] via-[#0B1221] to-[#17122B]">
          <Compass className="h-10 w-10 text-slate-500/60" aria-hidden="true" />
        </div>
      )}
      {overlayClassName && <div className={`pointer-events-none absolute inset-0 ${overlayClassName}`} />}
    </div>
  );
}

export function RiskIndicator({ level }: { level: RiskLevel }) {
  const config: Record<RiskLevel, { color: string; icon: React.ReactNode }> = {
    'Düşük risk': {
      color: 'text-emerald-400',
      icon: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    'Kontrollü risk': {
      color: 'text-sky-400',
      icon: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    'Yüksek risk': {
      color: 'text-orange-400',
      icon: <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    'Şu an önerilmez': {
      color: 'text-rose-400',
      icon: <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
  };

  const c = config[level] || config['Kontrollü risk'];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap ${c.color}`}>
      {c.icon}
      <span>{level}</span>
    </span>
  );
}

export function TimingText({ verdict }: { verdict: TimingVerdict }) {
  const colorMap: Record<TimingVerdict, string> = {
    'Bugün harekete geç': 'text-emerald-400',
    'Önce bilgi topla': 'text-sky-400',
    '7 gün bekle ve test et': 'text-orange-400',
    'Şimdilik bu kararı alma': 'text-rose-400',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${colorMap[verdict] || 'text-slate-200'}`}>
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{verdict}</span>
    </span>
  );
}

export function ScoreRing({
  score,
  size = 112,
  label = 'Genel Puan',
}: {
  score: number;
  size?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75 ? '#34D399' : clamped >= 50 ? '#38BDF8' : clamped >= 35 ? '#F97316' : '#F87171';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(148,163,184,0.16)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono-num text-2xl font-semibold text-slate-50 leading-none">{clamped}</span>
        <span className="mt-1 text-[11px] text-slate-400 leading-none">/ 100 · {label.split(' ')[0]}</span>
      </div>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-rose-500/30 bg-rose-950/25 p-4 text-sm text-rose-200 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
        <p className="leading-relaxed">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-500/20 whitespace-nowrap"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Tekrar dene
        </button>
      )}
    </div>
  );
}

export function LoadingPanel({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-orange-400" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-100">{title}</p>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
    </div>
  );
}

export function CrisisAlertCard({
  customMessage,
  customSteps,
}: {
  customMessage?: string;
  customSteps?: string[];
}) {
  const steps = customSteps && customSteps.length > 0 ? customSteps : CRISIS_HELP_CONTENT.immediateSteps;
  return (
    <section
      role="alert"
      className="rounded-2xl border border-violet-400/35 bg-[#151228] p-5 sm:p-6"
    >
      <div className="flex items-center gap-2.5 text-violet-300">
        <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
        <h3 className="font-display text-lg font-semibold text-slate-50">
          {CRISIS_HELP_CONTENT.title}
        </h3>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-200">
        {customMessage || CRISIS_HELP_CONTENT.message}
      </p>
      <ul className="mt-4 space-y-2.5 border-t border-violet-400/20 pt-4 text-sm text-slate-100">
        {steps.map((step, idx) => (
          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
            <span className="font-mono-num mt-0.5 text-xs font-semibold text-violet-300">
              {idx + 1}.
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a
          href="tel:112"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-400 whitespace-nowrap"
        >
          <PhoneCall className="h-4 w-4" aria-hidden="true" />
          112 Acil Çağrı’yı Ara
        </a>
        <p className="text-xs text-slate-400 max-w-md">{CRISIS_HELP_CONTENT.disclaimer}</p>
      </div>
    </section>
  );
}

export function LegalFooterNote({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`border-t border-slate-800/70 text-xs leading-relaxed text-slate-400 ${
        compact ? 'pt-4 mt-6' : 'pt-5 mt-8'
      }`}
    >
      <p>
        ROTA psikolog, doktor, avukat, mali müşavir veya yatırım danışmanı değildir. Finansal içerikler
        yatırım tavsiyesi veya getiri garantisi sunmaz. Vergi, SGK, işsizlik maaşı, Bağ-Kur, askerlik
        ve kıdem gibi resmi konular güncel mevzuata göre değişebilir; karar öncesi ilgili resmi kurum
        veya yetkili uzmandan teyit alman gerekir. Kriz durumunda Türkiye’de{' '}
        <a href="tel:112" className="text-slate-200 underline underline-offset-2 hover:text-orange-300">
          112
        </a>{' '}
        hattına başvurabilirsin.
      </p>
    </div>
  );
}
