import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
  Wind,
} from 'lucide-react';
import type {
  CultureCard,
  HomeFocus,
  MoodType,
  NavSection,
  RotaState,
} from '../types/rota';
import { rotaApi } from '../lib/api';
import { formatTRY } from '../lib/storage';
import {
  ErrorBanner,
  ImageWithFallback,
  LegalFooterNote,
  LoadingPanel,
  TimingText,
} from './ui/RotaPrimitives';

const CULTURE_IMG = '/src/assets/images/rota_culture_desk_1797784132426.jpg';

const MOOD_LIST: MoodType[] = [
  'Sakin',
  'Kararsız',
  'Kaygılı',
  'Tükenmiş',
  'Öfkeli',
  'Umutsuz',
  'Aşırı heyecanlı',
  'Uyuşmuş',
];

type FinancialTier = {
  label: string;
  levelIndex: number; // 1 (safe) .. 4 (critical)
  textClass: string;
  barClass: string;
  icon: React.ReactNode;
  summary: string;
};

function getFinancialRiskTier(
  monthlySurplus: number,
  runwayMonths: number,
  hasFixedExpenses: boolean,
  debt: number,
  income: number
): FinancialTier {
  if (!hasFixedExpenses) {
    return {
      label: 'Veri eksik',
      levelIndex: 2,
      textClass: 'text-violet-300',
      barClass: 'bg-violet-400',
      icon: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
      summary: 'Gerçek risk seviyesini görmek için aylık zorunlu giderlerini ekle.',
    };
  }
  const highDebtRatio = income > 0 && debt > income * 3;
  if (runwayMonths < 1 || monthlySurplus < 0) {
    return {
      label: 'Kritik risk',
      levelIndex: 4,
      textClass: 'text-rose-400',
      barClass: 'bg-rose-500',
      icon: <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />,
      summary: 'Acil durum tamponun 1 ayın altında. Ani istifa ve yeni borç ciddi baskı yaratır.',
    };
  }
  if (runwayMonths < 3 || highDebtRatio) {
    return {
      label: 'Yüksek risk',
      levelIndex: 3,
      textClass: 'text-orange-400',
      barClass: 'bg-orange-500',
      icon: <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />,
      summary: '3 aylık tampon hedefine henüz ulaşılmadı. Sabit gider artışına karşı temkinli kal.',
    };
  }
  if (runwayMonths < 6) {
    return {
      label: 'Kontrollü risk',
      levelIndex: 2,
      textClass: 'text-violet-300',
      barClass: 'bg-violet-400',
      icon: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
      summary: 'Temel güvenlik payın var. Büyük hamleleri önce test ederek ilerleyebilirsin.',
    };
  }
  return {
    label: 'Düşük risk',
    levelIndex: 1,
    textClass: 'text-emerald-400',
    barClass: 'bg-emerald-400',
    icon: <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
    summary: 'Güçlü bir nakit tamponun var. Kariyer adımlarında daha rahat manevra yapabilirsin.',
  };
}

export function HomeView({
  state,
  onNavigate,
  onToggleStep,
  onAddStep,
  onMoodChange,
  onUpdateHomeFocus,
  onUpdateCultureCard,
}: {
  state: RotaState;
  onNavigate: (section: NavSection) => void;
  onToggleStep: (stepId: string) => void;
  onAddStep: (title: string) => void;
  onMoodChange: (mood: MoodType) => void;
  onUpdateHomeFocus: (focus: HomeFocus) => void;
  onUpdateCultureCard: (card: CultureCard) => void;
}) {
  const [focusLoading, setFocusLoading] = useState(false);
  const [cultureLoading, setCultureLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newStep, setNewStep] = useState('');
  const [showAddStep, setShowAddStep] = useState(false);

  const { profile, weeklySteps, decisions, homeFocus, cultureCard } = state;
  const totalExpenses = profile.fixedExpenses + profile.variableExpenses;
  const monthlySurplus = profile.monthlyNetIncome - totalExpenses;
  const runwayMonths =
    profile.fixedExpenses > 0 ? profile.cashSavings / profile.fixedExpenses : 0;
  const threeMonthTarget = profile.fixedExpenses * 3;
  const bufferProgress =
    threeMonthTarget > 0 ? Math.min(100, Math.round((profile.cashSavings / threeMonthTarget) * 100)) : 0;

  const riskTier = getFinancialRiskTier(
    monthlySurplus,
    runwayMonths,
    profile.fixedExpenses > 0,
    profile.totalDebt,
    profile.monthlyNetIncome
  );

  const completedSteps = weeklySteps.filter((s) => s.done).length;
  const stepsTotal = weeklySteps.length;
  const stepProgress = stepsTotal > 0 ? Math.round((completedSteps / stepsTotal) * 100) : 0;

  const refreshFocus = async () => {
    setFocusLoading(true);
    setError(null);
    try {
      const next = await rotaApi.homeFocus(
        profile,
        decisions.map((d) => d.question)
      );
      onUpdateHomeFocus(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Günlük odak güncellenemedi.');
    } finally {
      setFocusLoading(false);
    }
  };

  const refreshCulture = async () => {
    setCultureLoading(true);
    setError(null);
    try {
      const next = await rotaApi.cultureCard(profile);
      onUpdateCultureCard(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kültür kartı yenilenemedi.');
    } finally {
      setCultureLoading(false);
    }
  };

  const submitQuickStep = () => {
    if (!newStep.trim()) return;
    onAddStep(newStep);
    setNewStep('');
    setShowAddStep(false);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* 1. Hero Daily Goal Card — Deep Navy + Violet Atmosphere + Orange Primary Action */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-200/15 bg-gradient-to-br from-[#0F1733] via-[#121636] to-[#1A1233] p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-orange-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl"
        />

        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300/90">
            <span>
              {profile.name ? `Merhaba ${profile.name}` : 'Bugünün odağı'} · {profile.city} ·{' '}
              {profile.housing}
            </span>
            <button
              type="button"
              onClick={refreshFocus}
              disabled={focusLoading}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-violet-200 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${focusLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Odağı yenile
            </button>
          </div>

          <p className="mt-4 text-xs font-semibold text-orange-400">Bugünün ana hedefi</p>
          <h1 className="mt-1.5 font-display text-[clamp(1.5rem,3vw,2.2rem)] font-bold leading-[1.18] tracking-tight text-white max-w-3xl">
            {homeFocus?.dailyFocus ||
              'Bugün büyük karar verme günü değil. Önce mevcut riskini kontrol altında tut ve tek bir somut adım at.'}
          </h1>

          {profile.sixMonthGoal && (
            <div className="mt-4 flex items-start gap-2 text-sm text-indigo-100/85">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
              <p className="leading-relaxed">
                <span className="font-semibold text-violet-200">6 aylık hedef: </span>
                {profile.sixMonthGoal}
              </p>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => onNavigate('ask')}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 text-sm font-semibold text-white transition-all duration-150 hover:from-orange-400 hover:to-orange-500 active:scale-[0.98] whitespace-nowrap"
            >
              Şu an ne yapmalıyım?
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calm')}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-violet-400/35 bg-violet-500/15 px-5 py-2.5 text-sm font-semibold text-violet-100 transition-colors hover:bg-violet-500/25 active:scale-[0.98] whitespace-nowrap"
            >
              <Wind className="h-4 w-4" aria-hidden="true" />
              Kafam doldu
            </button>
          </div>

          {/* Timing & Single Risk Row */}
          <div className="mt-6 grid gap-5 border-t border-indigo-200/15 pt-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-300/80">
                Karar mı vermelisin, beklemek mi daha doğru?
              </p>
              <div className="mt-1.5">
                <TimingText verdict={homeFocus?.shouldDecideNow || 'Önce bilgi topla'} />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {homeFocus?.shouldDecideReason ||
                  'Mevcut nakit tamponu ve gider dengeni görmeden radikal karar alma.'}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-orange-300">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Bugün kaçınılması gereken risk
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-100">
                {homeFocus?.riskToAvoid ||
                  state.onboardingSummary?.riskyDecisionToAvoid.title ||
                  'Acil durum fonunu tüketmeden yeni borç veya plansız iş bırakma riskine girmek.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} />}
      {focusLoading && <LoadingPanel title="Bugünün odağı güncelleniyor..." />}

      {/* 2. High-Visibility Priority Grid: Weekly 3 Steps + Financial Risk Level */}
      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        {/* Weekly 3 Steps — Prominent Interactive Card */}
        <section className="flex flex-col rounded-3xl border border-indigo-200/15 bg-[#0C1226] p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-orange-400">Haftalık aksiyon</p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-slate-50">
                Bu hafta yapılacak 3 adım
              </h2>
            </div>
            <div className="text-right">
              <span className="font-mono-num text-lg font-semibold text-white">
                {completedSteps}/{stepsTotal || 3}
              </span>
              <p className="text-[11px] text-slate-400">tamamlandı</p>
            </div>
          </div>

          {/* Sleek Orange -> Violet Progress Bar */}
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-indigo-950/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-violet-500 transition-[width] duration-300 ease-out"
              style={{ width: `${stepProgress}%` }}
            />
          </div>

          {weeklySteps.length === 0 ? (
            <div className="mt-5 flex-1 py-4 text-sm text-slate-400">
              <p>
                Henüz haftalık adım eklenmemiş. “Şu an ne yapmalıyım?” ekranından bir karar
                sorduğunda adımlar otomatik buraya eklenir.
              </p>
            </div>
          ) : (
            <ul className="mt-5 flex-1 divide-y divide-indigo-200/10">
              {weeklySteps.map((step, idx) => (
                <li key={step.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onToggleStep(step.id)}
                    className="group flex min-h-[52px] w-full items-start gap-3.5 rounded-xl py-1 text-left transition-colors"
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        step.done
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-indigo-300/30 bg-[#080D1D] text-transparent group-hover:border-orange-400'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono-num text-xs font-semibold text-violet-300 shrink-0">
                          0{idx + 1}.
                        </span>
                        <p
                          className={`text-sm font-medium leading-relaxed transition-colors ${
                            step.done ? 'text-slate-500 line-through' : 'text-slate-100'
                          }`}
                        >
                          {step.title}
                        </p>
                      </div>
                      <p className="mt-1 pl-7 text-xs text-slate-400">
                        {step.duration} · {step.cost}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Add Custom Step */}
          <div className="mt-4 border-t border-indigo-200/10 pt-3.5">
            {!showAddStep ? (
              <button
                type="button"
                onClick={() => setShowAddStep(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-violet-300 transition-colors hover:text-orange-300"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Kendi küçük adımını ekle
              </button>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={newStep}
                  onChange={(e) => setNewStep(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitQuickStep();
                  }}
                  placeholder="Örn: Bugün 20 dk CV’deki eksik rakamları topla"
                  className="min-h-[42px] flex-1 rounded-xl border border-indigo-300/20 bg-[#070B18] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={submitQuickStep}
                    className="min-h-[42px] rounded-xl bg-orange-500 px-4 text-xs font-semibold text-white hover:bg-orange-400 whitespace-nowrap"
                  >
                    Ekle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddStep(false);
                      setNewStep('');
                    }}
                    className="min-h-[42px] rounded-xl border border-indigo-200/15 px-3 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Financial Risk Level Card */}
        <section className="flex flex-col justify-between rounded-3xl border border-indigo-200/15 bg-gradient-to-b from-[#0E142B] to-[#0C1124] p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-violet-300">Finansal risk seviyesi</p>
                <div className={`mt-1.5 flex items-center gap-2 font-display text-2xl font-bold ${riskTier.textClass}`}>
                  {riskTier.icon}
                  <span>{riskTier.label}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('money')}
                aria-label="Para ve bütçe detayına git"
                className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-indigo-200/15 bg-[#141C38] text-slate-200 transition-colors hover:border-orange-400/50 hover:text-orange-300"
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* 4-segment Financial Risk Gauge */}
            <div className="mt-5">
              <div className="grid grid-cols-4 gap-1.5" aria-label={`Risk seviyesi ${riskTier.levelIndex}/4`}>
                {[1, 2, 3, 4].map((seg) => (
                  <div
                    key={seg}
                    className={`h-2.5 rounded-full transition-colors ${
                      seg <= riskTier.levelIndex ? riskTier.barClass : 'bg-indigo-950/90'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{riskTier.summary}</p>
            </div>

            {/* Key Numbers */}
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-200/10 pt-4">
              <div>
                <p className="text-xs text-slate-400">Aylık net fazla</p>
                <p
                  className={`font-mono-num mt-1 text-xl font-semibold ${
                    monthlySurplus >= 0 ? 'text-white' : 'text-rose-400'
                  }`}
                >
                  {formatTRY(monthlySurplus)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Nakit tamponu</p>
                <p className={`font-mono-num mt-1 text-xl font-semibold ${riskTier.textClass}`}>
                  {runwayMonths.toFixed(1)} ay
                </p>
              </div>
            </div>

            {/* 3-Month Emergency Buffer Progress */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>3 aylık acil durum hedefi</span>
                <span className="font-mono-num text-slate-200">%{bufferProgress}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-indigo-950/90">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    bufferProgress >= 100 ? 'bg-emerald-400' : 'bg-orange-500'
                  }`}
                  style={{ width: `${bufferProgress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-200/10 pt-3.5 text-xs text-slate-400 font-mono-num">
            <span>Birikim: {formatTRY(profile.cashSavings)} · Borç: {formatTRY(profile.totalDebt)}</span>
            <button
              type="button"
              onClick={() => onNavigate('money')}
              className="font-sans font-semibold text-orange-400 hover:text-orange-300 whitespace-nowrap"
            >
              Bütçeyi incele
            </button>
          </div>
        </section>
      </div>

      {/* 3. Mood Quick Strip */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">Şu anki ruh halin</h2>
          <span className="text-xs text-slate-400">Yanıt tonu ve günlük öneri buna göre ayarlanır</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {MOOD_LIST.map((mood) => {
            const active = profile.currentMood === mood;
            return (
              <button
                key={mood}
                type="button"
                onClick={() => onMoodChange(mood)}
                className={`min-h-[42px] shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'border-violet-400/70 bg-gradient-to-r from-violet-600/35 to-orange-500/20 text-white'
                    : 'border-indigo-200/12 bg-[#0C1226] text-slate-400 hover:border-violet-400/35 hover:text-slate-100'
                }`}
              >
                {mood}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Secondary Context Row: Career Direction + Recent Theme */}
      <div className="grid gap-5 sm:grid-cols-2">
        <section className="flex flex-col justify-between rounded-3xl border border-indigo-200/12 bg-[#0C1226] p-5 transition-colors hover:border-violet-400/30">
          <div>
            <p className="text-xs font-semibold text-violet-300">Kariyer yönü</p>
            <p className="mt-2 font-display text-base font-semibold leading-snug text-slate-100">
              {profile.targetRole || profile.sixMonthGoal || 'Hedef yönünü belirle'}
            </p>
            {profile.skills.length > 0 && (
              <p className="mt-2 text-xs text-slate-400">
                Beceriler: {profile.skills.slice(0, 3).join(' · ')}
              </p>
            )}
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate('career')}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-orange-400 hover:text-orange-300 whitespace-nowrap"
            >
              Yol haritasına git
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-3xl border border-indigo-200/12 bg-[#0C1226] p-5 transition-colors hover:border-violet-400/30">
          <div>
            <p className="text-xs font-semibold text-orange-300">Son konuşmalardan tema</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {homeFocus?.recentThemeHighlight ||
                (decisions.length > 0
                  ? `Son kararında “${decisions[0].detectedTheme}” teması öne çıkıyor gibi görünüyor.`
                  : 'İlk kararını sorduğunda tekrar eden temaları burada özetlemeye başlayacağız.')}
            </p>
          </div>
          <div className="mt-4 flex justify-end gap-4">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex min-h-[36px] items-center text-xs font-medium text-slate-400 hover:text-slate-200 whitespace-nowrap"
            >
              Geçmişi gör
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ask')}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-violet-300 hover:text-violet-200 whitespace-nowrap"
            >
              Devam et
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* 5. Daily Culture & Growth Card */}
      <section className="overflow-hidden rounded-3xl border border-indigo-200/15 bg-[#0C1226]">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="relative min-h-[200px] lg:col-span-4 lg:min-h-full">
            <ImageWithFallback
              src={CULTURE_IMG}
              alt="Gece lambasıyla aydınlatılmış çalışma masasında kitap ve kahve"
              className="h-full w-full"
              overlayClassName="bg-gradient-to-t from-[#0C1226] via-[#0C1226]/25 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0C1226]"
            />
          </div>
          <div className="p-5 sm:p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-orange-400">
                Günlük kültür ve gelişim kartı
                {cultureCard ? ` · ${cultureCard.type}` : ''}
                {cultureCard?.timeRequired ? ` · ${cultureCard.timeRequired}` : ''}
              </p>
              <button
                type="button"
                onClick={refreshCulture}
                disabled={cultureLoading}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-violet-200 hover:bg-white/5 hover:text-white disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${cultureLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Yeni öneri
              </button>
            </div>

            {cultureLoading ? (
              <div className="mt-4">
                <LoadingPanel title="Ruh haline uygun yeni öneri hazırlanıyor..." />
              </div>
            ) : cultureCard ? (
              <>
                <h2 className="mt-2 font-display text-xl font-bold text-slate-50">
                  {cultureCard.title}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {cultureCard.creator}
                  {cultureCard.year ? ` · ${cultureCard.year}` : ''}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {cultureCard.whyRecommended}
                </p>
                <div className="mt-4 grid gap-4 border-t border-indigo-200/10 pt-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-400">Ruh halinle bağı</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">
                      {cultureCard.moodConnection}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-violet-300">Mikro aksiyon</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">
                      {cultureCard.microAction}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-300">
                Ruh haline uygun gerçek bir kitap, film, belgesel, podcast veya 15 dakikalık
                egzersiz önerisi almak için “Yeni öneri” butonuna dokun.
              </p>
            )}
          </div>
        </div>
      </section>

      <LegalFooterNote />
    </div>
  );
}
