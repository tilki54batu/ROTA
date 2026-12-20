import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Compass,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import type {
  HousingStatus,
  MainChallenge,
  OnboardingSummary,
  UserProfile,
} from '../types/rota';
import { rotaApi } from '../lib/api';
import { EMPTY_PROFILE, formatTRY } from '../lib/storage';
import { ErrorBanner, ImageWithFallback, LegalFooterNote, LoadingPanel } from './ui/RotaPrimitives';
import { PWAInstallButton } from './ui/PWAInstallButton';

const HERO_IMG = '/src/assets/images/rota_onboarding_hero_1797784132428.jpg';

const HOUSING_OPTIONS: HousingStatus[] = ['Kira', 'Aile yanında', 'Yurt', 'Ev arkadaşı', 'Diğer'];

const CHALLENGE_OPTIONS: MainChallenge[] = [
  'Kariyer',
  'Para',
  'İşsizlik',
  'İlişki/evlilik',
  'Aile baskısı',
  'Eğitim',
  'Ruh hali',
  'Karar verememe',
  'Diğer',
];

const SUGGESTED_SKILLS = [
  'İletişim ve ikna',
  'Excel ve raporlama',
  'İçerik kurgusu',
  'Tasarım / Canva',
  'Sosyal medya',
  'Satış ve müşteri ilişkileri',
  'Yazılım / teknik destek',
  'İngilizce',
  'Araştırma ve analiz',
  'Organizasyon ve takip',
];

const POPULAR_CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Kocaeli', 'Konya', 'Eskişehir'];

export function Onboarding({
  onComplete,
  onUseDemo,
}: {
  onComplete: (profile: UserProfile, summary: OnboardingSummary) => void;
  onUseDemo: () => void;
}) {
  const [step, setStep] = useState<number>(0); // 0=intro, 1..5=questions, 6=summary
  const [profile, setProfile] = useState<UserProfile>({ ...EMPTY_PROFILE });
  const [skillInput, setSkillInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<OnboardingSummary | null>(null);

  const toggleSkill = (skill: string) => {
    setProfile((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter((s) => s !== skill)
        : [...prev.skills, skill].slice(0, 6),
    }));
  };

  const addCustomSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (!profile.skills.includes(trimmed)) {
      setProfile((prev) => ({ ...prev, skills: [...prev.skills, trimmed].slice(0, 6) }));
    }
    setSkillInput('');
  };

  const validateAndNext = () => {
    setFormError(null);
    if (step === 1 && !profile.city.trim()) {
      setFormError('Lütfen yaşadığın şehri yaz.');
      return;
    }
    if (step === 2 && (profile.monthlyNetIncome < 0 || profile.fixedExpenses < 0)) {
      setFormError('Gelir ve gider tutarları negatif olamaz.');
      return;
    }
    if (step === 4 && profile.skills.length === 0) {
      setFormError('En az 1 beceri seç veya ekle.');
      return;
    }
    if (step === 5) {
      if (profile.sixMonthGoal.trim().length < 6) {
        setFormError('Önümüzdeki 6 ay için kısa ve net bir hedef yaz.');
        return;
      }
      void generateSummary();
      return;
    }
    setStep((s) => s + 1);
  };

  const generateSummary = async () => {
    setLoading(true);
    setFormError(null);
    try {
      const result = await rotaApi.onboardingSummary(profile);
      setSummary(result);
      setStep(6);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Özet oluşturulamadı.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 0) {
    return (
      <div className="min-h-dvh bg-[#070B14] text-slate-100">
        <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Compass className="h-6 w-6 text-orange-500" aria-hidden="true" />
              <span className="font-display text-xl font-bold tracking-tight text-slate-50">
                ROTA
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <PWAInstallButton variant="icon" />
              <button
                type="button"
                onClick={onUseDemo}
                className="min-h-[40px] rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white whitespace-nowrap"
              >
                Örnek profili aç
              </button>
            </div>
          </div>

          <div className="mt-8 grid flex-1 items-stretch gap-8 lg:mt-12 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-orange-400">
                18–30 yaş · Türkiye şartlarına göre dijital yaşam pusulası
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-slate-50">
                Klişe motivasyon yok. Önce gerçeklik, sonra net bir adım.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
                Kariyer, kira, borç, işsizlik, tükenmişlik ya da büyük bir karar eşiğindeyken
                düşüncelerini sakinleştir, riskleri gör ve bu hafta yapabileceğin uygulanabilir
                adımları çıkar.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-400 active:scale-[0.99] whitespace-nowrap"
                >
                  5 kısa soruyla başla
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onUseDemo}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-[#0E1526] px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-[#141D33] whitespace-nowrap"
                >
                  <UserCheck className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  Örnek profil ile dene
                </button>
              </div>

              <div className="mt-8 border-t border-slate-800/80 pt-5 text-sm leading-relaxed text-slate-400">
                <p className="font-medium text-slate-300">Örnek profil:</p>
                <p className="mt-1">
                  24 yaşında, İstanbul’da kirada yaşayan, gelir-gider dengesi zorlanan, kariyer
                  değiştirmek isteyen ve geleceğiyle ilgili kararsız bir genç.
                </p>
              </div>
            </div>

            <div className="flex flex-col lg:col-span-6">
              <div className="relative flex-1 overflow-hidden rounded-3xl border border-slate-800/80 min-h-[260px] lg:min-h-[440px]">
                <ImageWithFallback
                  src={HERO_IMG}
                  alt="Akşam üzeri İstanbul Boğazı manzarası"
                  className="h-full w-full"
                  overlayClassName="bg-gradient-to-t from-[#070B14]/90 via-[#070B14]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <p className="text-xs font-medium text-slate-300">60 saniyede netlik</p>
                  <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-slate-100">
                    <div>
                      <span className="font-mono-num text-xs text-orange-400">01.</span>
                      <p className="mt-0.5 font-medium">Ne yapmaman gerektiğini gör</p>
                    </div>
                    <div>
                      <span className="font-mono-num text-xs text-orange-400">02.</span>
                      <p className="mt-0.5 font-medium">Finansal riskini gerçek sayıyla ölç</p>
                    </div>
                    <div>
                      <span className="font-mono-num text-xs text-orange-400">03.</span>
                      <p className="mt-0.5 font-medium">Bu hafta yapılacak 3 adımı al</p>
                    </div>
                    <div>
                      <span className="font-mono-num text-xs text-orange-400">04.</span>
                      <p className="mt-0.5 font-medium">Gerektiğinde uzman teyidini bil</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <LegalFooterNote />
        </div>
      </div>
    );
  }

  if (step === 6 && summary) {
    return (
      <div className="min-h-dvh bg-[#070B14] text-slate-100 px-4 py-6 sm:px-6 lg:py-10">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-orange-500" aria-hidden="true" />
              <span className="font-display text-lg font-bold">ROTA</span>
            </div>
            <button
              type="button"
              onClick={() => setStep(5)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-sm text-slate-300 hover:bg-slate-800/70 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Yanıtları düzenle
            </button>
          </div>

          <header className="mt-6">
            <p className="text-xs font-medium text-orange-400">Kişisel başlangıç özeti</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-50">
              {profile.name ? `${profile.name}, ` : ''}tabloyu netleştirelim.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              {summary.situationSummary}
            </p>
          </header>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <section className="rounded-2xl border border-rose-500/30 bg-[#18111A] p-5">
              <div className="flex items-center gap-2 text-rose-400">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-semibold">Şu an kaçınman gereken 1 riskli karar</h2>
              </div>
              <p className="mt-3 font-display text-lg font-semibold text-slate-50">
                {summary.riskyDecisionToAvoid.title}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {summary.riskyDecisionToAvoid.why}
              </p>
            </section>

            <section className="rounded-2xl border border-orange-500/25 bg-[#0E1526] p-5">
              <div className="flex items-center gap-2 text-orange-400">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-semibold">En önemli finansal risk</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                {summary.topFinancialRisk}
              </p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-800/80 pt-3 text-xs text-slate-400 font-mono-num">
                <span>Gelir: {formatTRY(profile.monthlyNetIncome)}</span>
                <span>Zorunlu gider: {formatTRY(profile.fixedExpenses)}</span>
                <span>Birikim: {formatTRY(profile.cashSavings)}</span>
              </div>
            </section>
          </div>

          <section className="mt-6 rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-slate-50">
              En büyük 3 baskı alanı
            </h2>
            <div className="mt-4 divide-y divide-slate-800/70">
              {summary.topPressureAreas.map((item, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-slate-100">
                    <span className="font-mono-num mr-2 text-sky-400">0{idx + 1}.</span>
                    {item.title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-400">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-50">
                En güçlü 3 beceri
              </h2>
              <span className="text-xs text-slate-400">Kariyer ve ek gelir kaldıraçların</span>
            </div>
            <p className="mt-3 text-base font-medium text-sky-300">
              {summary.topSkills.join('  ·  ')}
            </p>
          </section>

          <section className="mt-6 rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Önümüzdeki 30 gün için gerçekçi başlangıç planı
            </h2>
            <div className="mt-4 divide-y divide-slate-800/70">
              {summary.thirtyDayPlan.map((w, idx) => (
                <div key={idx} className="grid gap-1 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-12 sm:gap-4">
                  <div className="sm:col-span-3">
                    <p className="font-mono-num text-xs font-semibold text-orange-400">{w.week}</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-100">{w.focus}</p>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-300 sm:col-span-9">{w.action}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => onComplete(profile, summary)}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-400 sm:w-auto"
            >
              Ana sayfama geç
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="text-xs text-slate-400">
              Verilerin yalnızca bu tarayıcıda (localStorage) saklanır.
            </p>
          </div>

          <LegalFooterNote />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#070B14] px-4 py-6 text-slate-100 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Geri
          </button>
          <span className="font-mono-num text-xs text-slate-400">Soru {step} / 5</span>
        </div>

        <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-orange-500 transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>

        <div className="mt-8 rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-8">
          {step === 1 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-50">
                Şu anda hangi şehirde yaşıyorsun ve barınma durumun nasıl?
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Gerçekçi bir değerlendirme için kira ve şehir maliyetini bilmemiz gerekir.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="onb-name" className="text-xs font-medium text-slate-300">
                    Sana nasıl hitap edelim? (opsiyonel)
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Örn: Deniz"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="onb-age" className="text-xs font-medium text-slate-300">
                    Yaşın
                  </label>
                  <input
                    id="onb-age"
                    type="number"
                    min={18}
                    max={35}
                    value={profile.age}
                    onChange={(e) => setProfile((p) => ({ ...p, age: Number(e.target.value) || 18 }))}
                    className="font-mono-num mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="onb-city" className="text-xs font-medium text-slate-300">
                  Şehir
                </label>
                <input
                  id="onb-city"
                  type="text"
                  value={profile.city}
                  onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                  placeholder="Şehir yaz"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {POPULAR_CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setProfile((p) => ({ ...p, city }))}
                      className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        profile.city === city
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                          : 'bg-[#070B14] text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <p className="text-xs font-medium text-slate-300">Barınma durumun</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {HOUSING_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setProfile((p) => ({ ...p, housing: opt }))}
                      className={`min-h-[44px] rounded-xl border px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                        profile.housing === opt
                          ? 'border-orange-500/70 bg-orange-500/15 text-orange-200'
                          : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-50">
                Aylık yaklaşık net gelirin ve zorunlu giderlerin ne kadar?
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Kesin kuruşuna gerek yok; tahmini aralık yeterli. Gelirin yoksa 0 yazabilirsin.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="onb-income" className="text-xs font-medium text-slate-300">
                    Aylık net gelir (TL)
                  </label>
                  <input
                    id="onb-income"
                    type="number"
                    min={0}
                    step={500}
                    value={profile.monthlyNetIncome}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, monthlyNetIncome: Number(e.target.value) || 0 }))
                    }
                    className="font-mono-num mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="onb-fixed" className="text-xs font-medium text-slate-300">
                    Zorunlu giderler (kira, fatura, ulaşım, borç)
                  </label>
                  <input
                    id="onb-fixed"
                    type="number"
                    min={0}
                    step={500}
                    value={profile.fixedExpenses}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, fixedExpenses: Number(e.target.value) || 0 }))
                    }
                    className="font-mono-num mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="onb-savings" className="text-xs font-medium text-slate-300">
                    Nakit birikim (opsiyonel, TL)
                  </label>
                  <input
                    id="onb-savings"
                    type="number"
                    min={0}
                    step={1000}
                    value={profile.cashSavings}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, cashSavings: Number(e.target.value) || 0 }))
                    }
                    className="font-mono-num mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="onb-debt" className="text-xs font-medium text-slate-300">
                    Toplam borç (opsiyonel, TL)
                  </label>
                  <input
                    id="onb-debt"
                    type="number"
                    min={0}
                    step={1000}
                    value={profile.totalDebt}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, totalDebt: Number(e.target.value) || 0 }))
                    }
                    className="font-mono-num mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-sm">
                <span className="text-slate-400">Zorunlu gider sonrası kalan</span>
                <span
                  className={`font-mono-num font-semibold ${
                    profile.monthlyNetIncome - profile.fixedExpenses >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {formatTRY(profile.monthlyNetIncome - profile.fixedExpenses)}
                </span>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-50">
                Şu anda seni en çok zorlayan konu ne?
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Tek bir ana odak seçelim; diğer başlıkları içeride istediğin zaman açabilirsin.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {CHALLENGE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, mainChallenge: opt }))}
                    className={`min-h-[48px] rounded-xl border px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                      profile.mainChallenge === opt
                        ? 'border-orange-500/70 bg-orange-500/15 text-orange-200'
                        : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-50">
                En güçlü olduğunu düşündüğün becerilerin neler?
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Büyük unvanlar değil, gerçekten yapabildiğin işleri seç (en fazla 6 tane).
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {SUGGESTED_SKILLS.map((skill) => {
                  const selected = profile.skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        selected
                          ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                          : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomSkill();
                    }
                  }}
                  placeholder="Başka bir beceri ekle..."
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addCustomSkill}
                  className="min-h-[44px] rounded-xl border border-slate-700 bg-[#141D33] px-4 text-sm font-semibold text-slate-100 hover:border-slate-500 whitespace-nowrap"
                >
                  Ekle
                </button>
              </div>

              {profile.skills.length > 0 && (
                <p className="mt-4 text-xs text-slate-400">
                  Seçilenler: <span className="text-slate-200">{profile.skills.join(' · ')}</span>
                </p>
              )}
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-50">
                Önümüzdeki 6 ay içinde ulaşmak istediğin tek ana hedef ne?
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Abartılı olmasın. Gerçekten işine yarayacak, somut bir cümle yaz.
              </p>

              <textarea
                rows={4}
                value={profile.sixMonthGoal}
                onChange={(e) => setProfile((p) => ({ ...p, sixMonthGoal: e.target.value }))}
                placeholder="Örn: İşimi bırakmadan daha iyi maaşlı bir dijital pazarlama pozisyonuna geçmek ve 2 aylık acil durum fonu oluşturmak."
                className="mt-5 w-full rounded-xl border border-slate-700/80 bg-[#070B14] p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
              />

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="onb-cur-role" className="text-xs font-medium text-slate-300">
                    Mevcut iş / bölüm (opsiyonel)
                  </label>
                  <input
                    id="onb-cur-role"
                    type="text"
                    value={profile.currentRole}
                    onChange={(e) => setProfile((p) => ({ ...p, currentRole: e.target.value }))}
                    placeholder="Örn: Öğrenci / Destek Uzmanı"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="onb-target-role" className="text-xs font-medium text-slate-300">
                    Hedeflediğin rol / alan (opsiyonel)
                  </label>
                  <input
                    id="onb-target-role"
                    type="text"
                    value={profile.targetRole}
                    onChange={(e) => setProfile((p) => ({ ...p, targetRole: e.target.value }))}
                    placeholder="Örn: Dijital Pazarlama"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {formError && (
            <div className="mt-5 space-y-2">
              <ErrorBanner
                message={formError}
                onRetry={step === 5 ? () => void generateSummary() : undefined}
              />
              {step === 5 && (
                <button
                  type="button"
                  onClick={() =>
                    onComplete(profile, {
                      situationSummary: `${profile.city} şehrinde ${profile.housing.toLowerCase()} koşulunda yaşıyorsun. Ana odağın: ${profile.mainChallenge}.`,
                      topPressureAreas: [
                        { title: profile.mainChallenge, detail: 'Profilindeki öncelikli zorluk alanı.' },
                        {
                          title: 'Nakit tamponu takibi',
                          detail: `Aylık zorunlu giderin ${formatTRY(profile.fixedExpenses)} ve birikimin ${formatTRY(profile.cashSavings)}.`,
                        },
                        {
                          title: '6 aylık hedefe odaklanmak',
                          detail: profile.sixMonthGoal,
                        },
                      ],
                      topFinancialRisk:
                        profile.fixedExpenses > 0 && profile.cashSavings < profile.fixedExpenses * 3
                          ? `Nakit birikimin 3 aylık zorunlu giderin (${formatTRY(profile.fixedExpenses * 3)}) altında.`
                          : 'Büyük borç veya sabit gider artışı öncesi aylık net fazlanı kontrol et.',
                      topSkills: profile.skills.slice(0, 3),
                      thirtyDayPlan: [
                        { week: '1. Hafta', focus: 'Durumu ölç', action: 'Son 30 günlük zorunlu giderlerini listele.' },
                        { week: '2. Hafta', focus: 'Hedefi küçült', action: '6 aylık hedefini 3 haftalık küçük adıma böl.' },
                        { week: '3. Hafta', focus: 'Bilgi topla', action: 'Bana Sor ekranından en kritik kararını değerlendir.' },
                        { week: '4. Hafta', focus: 'Kontrol et', action: 'Ay sonu gelir-gider dengeni güncelleyip yeni plan çıkar.' },
                      ],
                      riskyDecisionToAvoid: {
                        title: 'Nakit tamponu olmadan acele karar almak',
                        why: 'Gelir veya birikim güvencesi olmadan radikal adım atmak gereksiz baskı yaratır.',
                      },
                    })
                  }
                  className="min-h-[40px] text-xs font-medium text-sky-400 underline underline-offset-4 hover:text-sky-300"
                >
                  Şimdilik temel özetle ana sayfaya geç
                </button>
              )}
            </div>
          )}

          {loading && (
            <div className="mt-5">
              <LoadingPanel
                title="Durum özetin hazırlanıyor..."
                subtitle="Baskı alanların, finansal riskin ve 30 günlük başlangıç planın oluşturuluyor."
              />
            </div>
          )}

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-5">
            <button
              type="button"
              onClick={onUseDemo}
              className="min-h-[44px] text-xs font-medium text-slate-400 underline underline-offset-4 hover:text-slate-200 whitespace-nowrap"
            >
              Örnek profili kullan
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={validateAndNext}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-400 disabled:opacity-50 whitespace-nowrap"
            >
              {step === 5 ? 'Özetimi oluştur' : 'Devam et'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
