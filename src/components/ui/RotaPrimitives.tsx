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
  overlayClassName = '',
  fallbackBg = 'bg-[#F3EDE2]',
}: {
  src: string;
  alt: string;
  className?: string;
  overlayClassName?: string;
  fallbackBg?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden ${fallbackBg} ${className}`}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className={`flex h-full w-full items-center justify-center ${fallbackBg}`}>
          <Compass className="h-9 w-9 text-[#566070]/50" aria-hidden="true" />
        </div>
      )}
      {overlayClassName && <div className={`pointer-events-none absolute inset-0 ${overlayClassName}`} />}
    </div>
  );
}

export function RiskIndicator({ level }: { level: RiskLevel }) {
  const config: Record<RiskLevel, { color: string; icon: React.ReactNode }> = {
    'Düşük risk': {
      color: 'text-[#1D6B45]',
      icon: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    'Kontrollü risk': {
      color: 'text-[#235D8F]',
      icon: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    'Yüksek risk': {
      color: 'text-[#B84A2C]',
      icon: <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />,
    },
    'Şu an önerilmez': {
      color: 'text-[#A62E2E]',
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
    'Bugün harekete geç': 'text-[#1D6B45]',
    'Önce bilgi topla': 'text-[#235D8F]',
    '7 gün bekle ve test et': 'text-[#B84A2C]',
    'Şimdilik bu kararı alma': 'text-[#A62E2E]',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${colorMap[verdict] || 'text-[#1E2430]'}`}>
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
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75 ? '#2E8B57' : clamped >= 50 ? '#3A7FB8' : clamped >= 35 ? '#F06A52' : '#C94444';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(30,36,48,0.1)"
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
        <span className="font-mono-num text-2xl font-semibold text-[#1E2430] leading-none">{clamped}</span>
        <span className="mt-1 text-[11px] text-[#566070] leading-none">/ 100 · {label.split(' ')[0]}</span>
      </div>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl bg-[#FCE2DA] p-4 text-sm text-[#5A2018] sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C8432B]" aria-hidden="true" />
        <p className="leading-relaxed">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#1E2430] transition-colors hover:bg-[#F3EDE2] whitespace-nowrap"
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
    <div className="flex items-center gap-3.5 rounded-2xl bg-[#F3EDE2] p-5">
      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#F06A52]" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#1E2430]">{title}</p>
        {subtitle && <p className="mt-0.5 text-xs text-[#566070]">{subtitle}</p>}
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
    <section role="alert" className="rounded-3xl bg-[#FCE2DA] p-5 sm:p-6 text-[#3B1813]">
      <div className="flex items-center gap-2.5">
        <PhoneCall className="h-5 w-5 shrink-0 text-[#C8432B]" aria-hidden="true" />
        <h3 className="font-display text-lg font-bold text-[#1E2430]">
          {CRISIS_HELP_CONTENT.title}
        </h3>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-[#3B1813]">
        {customMessage || CRISIS_HELP_CONTENT.message}
      </p>
      <ul className="mt-4 space-y-2 border-t border-[#1E2430]/10 pt-4 text-sm">
        {steps.map((step, idx) => (
          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
            <span className="font-mono-num mt-0.5 text-xs font-semibold text-[#C8432B]">
              {idx + 1}.
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a
          href="tel:112"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C8432B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#AD3722] whitespace-nowrap"
        >
          <PhoneCall className="h-4 w-4" aria-hidden="true" />
          112 Acil Çağrı’yı Ara
        </a>
        <p className="text-xs text-[#566070] max-w-md">{CRISIS_HELP_CONTENT.disclaimer}</p>
      </div>
    </section>
  );
}

export function LegalFooterNote({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`border-t border-[#1E2430]/10 text-xs leading-relaxed text-[#566070] ${
        compact ? 'pt-4 mt-6' : 'pt-5 mt-8'
      }`}
    >
      <p>
        ROTA psikolog, doktor, avukat, mali müşavir veya yatırım danışmanı değildir. Finansal
        içerikler yatırım tavsiyesi değildir. Vergi, SGK, işsizlik maaşı ve askerlik gibi resmi
        konularda yetkili kurumlardan teyit almanı öneririz. Acil durumlarda Türkiye’de{' '}
        <a href="tel:112" className="font-semibold text-[#1E2430] underline underline-offset-2">
          112
        </a>
        ’yi arayabilirsin.
      </p>
    </div>
  );
}
