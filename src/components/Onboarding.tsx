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

const ILLUS_MONEY = '/src/assets/images/rota_illus_money_1797786154256.jpg';
const ILLUS_CAREER = '/src/assets/images/rota_illus_career_1797786152563.jpg';
const ILLUS_CALM = '/src/assets/images/rota_illus_calm_1797786150915.jpg';
const ILLUS_TALK = '/src/assets/images/rota_illus_talk_1797786153148.jpg';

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
    if (step === 1) {
      if (!profile.city.trim()) {
        setFormError('Lütfen yaşadığın şehri yaz.');
        return;
      }
      if (profile.age < 18 || profile.age > 35) {
        setFormError('Yaşını 18–35 arasında yaz.');
        return;
      }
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

  const inputClass =
    'mt-1.5 min-h-[46px] w-full rounded-2xl bg-[#FBF7F0] px-4 text-sm text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#1E2430]/15';

  if (step === 0) {
    return (
      <div className="min-h-dvh bg-[#FBF7F0] text-[#1E2430]">
        <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1E2430] text-[#FAF1B6]">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-bold tracking-tight text-[#1E2430]">
                ROTA
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <PWAInstallButton variant="icon" />
              <button
                type="button"
                onClick={onUseDemo}
                className="min-h-[40px] rounded-2xl bg-[#F3EDE2] px-3.5 text-xs font-semibold text-[#1E2430] hover:bg-[#EAE1D2] whitespace-nowrap"
              >
                Örnek profili aç
              </button>
            </div>
          </div>

          <div className="mt-10 grid flex-1 items-center gap-10 lg:mt-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <h1 className="font-display text-[clamp(2.2rem,5vw,3.4rem)] font-bold leading-[1.08] tracking-tight text-[#1E2430] [text-wrap:balance]">
                ROTA’ya hoş geldin.
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-[#4C5564] sm:text-lg">
                Hayatını bir gecede düzeltmeye çalışmayacağız. Önce kafandaki düğümü bulacağız,
                sonra bugün atabileceğin en küçük adımı seçeceğiz.
              </p>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-7 text-sm font-semibold text-[#FBF7F0] transition-colors hover:bg-[#313A4B] whitespace-nowrap"
                >
                  5 kısa soruyla başla
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onUseDemo}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#FAF1B6] px-5 text-sm font-semibold text-[#1E2430] transition-colors hover:bg-[#F5E99E] whitespace-nowrap"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  Örnek profil ile dene
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 lg:col-span-6">
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-[#D8ECFC] p-5 text-center">
                <ImageWithFallback
                  src={ILLUS_MONEY}
                  alt="Para ve kahve"
                  className="h-24 w-24 rounded-2xl sm:h-28 sm:w-28"
                  fallbackBg="bg-[#D8ECFC]"
                />
                <span className="text-sm font-bold text-[#1E2430]">Para</span>
              </div>
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-[#D8F0E1] p-5 text-center">
                <ImageWithFallback
                  src={ILLUS_CAREER}
                  alt="Yol ayrımı ve çanta"
                  className="h-24 w-24 rounded-2xl sm:h-28 sm:w-28"
                  fallbackBg="bg-[#D8F0E1]"
                />
                <span className="text-sm font-bold text-[#1E2430]">Kariyer</span>
              </div>
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-[#FCE2DA] p-5 text-center">
                <ImageWithFallback
                  src={ILLUS_CALM}
                  alt="Sakin nefes"
                  className="h-24 w-24 rounded-2xl sm:h-28 sm:w-28"
                  fallbackBg="bg-[#FCE2DA]"
                />
                <span className="text-sm font-bold text-[#1E2430]">Kafam çok dolu</span>
              </div>
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-[#FAF1B6] p-5 text-center">
                <ImageWithFallback
                  src={ILLUS_TALK}
                  alt="Konuşma balonu"
                  className="h-24 w-24 rounded-2xl sm:h-28 sm:w-28"
                  fallbackBg="bg-[#FAF1B6]"
                />
                <span className="text-sm font-bold text-[#1E2430]">Biraz konuşalım</span>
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
      <div className="min-h-dvh bg-[#FBF7F0] px-4 py-6 text-[#1E2430] sm:px-6 lg:py-10">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1E2430] text-[#FAF1B6]">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold">ROTA</span>
            </div>
            <button
              type="button"
              onClick={() => setStep(5)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#F3EDE2] px-3.5 text-xs font-semibold text-[#1E2430]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Düzenle
            </button>
          </div>

          <header className="mt-6">
            <p className="text-xs font-semibold text-[#566070]">Kişisel başlangıç özeti</p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#1E2430]">
              {profile.name ? `${profile.name}, ` : ''}tabloyu sadeleştirelim.
            </h1>
            <p className="mt-2 text-base leading-relaxed text-[#434954]">
              {summary.situationSummary}
            </p>
          </header>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <section className="rounded-3xl bg-[#FCE2DA] p-5">
              <div className="flex items-center gap-2 text-[#B84A2C]">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="text-xs font-bold">Şu an kaçınman gereken risk</h2>
              </div>
              <p className="mt-2 font-display text-lg font-bold text-[#1E2430]">
                {summary.riskyDecisionToAvoid.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4D1D16]">
                {summary.riskyDecisionToAvoid.why}
              </p>
            </section>

            <section className="rounded-3xl bg-[#D8ECFC] p-5">
              <div className="flex items-center gap-2 text-[#235D8F]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="text-xs font-bold">Önce cebimize bakalım</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#1E2430]">
                {summary.topFinancialRisk}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-[#1E2430]/10 pt-2.5 font-mono-num text-xs text-[#2C4B68]">
                <span>Gelir: {formatTRY(profile.monthlyNetIncome)}</span>
                <span>Zorunlu: {formatTRY(profile.fixedExpenses)}</span>
                <span>Birikim: {formatTRY(profile.cashSavings)}</span>
              </div>
            </section>
          </div>

          <section className="mt-5 rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#1E2430]">
              Önümüzdeki 30 günün küçük adımları
            </h2>
            <div className="mt-4 divide-y divide-[#1E2430]/8">
              {summary.thirtyDayPlan.map((w, idx) => (
                <div key={idx} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-12 sm:gap-4">
                  <div className="sm:col-span-3">
                    <p className="font-mono-num text-xs font-bold text-[#1D6B45]">{w.week}</p>
                    <p className="mt-0.5 text-sm font-bold text-[#1E2430]">{w.focus}</p>
                  </div>
                  <p className="text-sm leading-relaxed text-[#434954] sm:col-span-9">{w.action}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => onComplete(profile, summary)}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-7 text-sm font-semibold text-[#FBF7F0] hover:bg-[#313A4B] sm:w-auto"
            >
              Ana sayfama geç
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="text-xs text-[#6B7380]">Verilerin sadece bu tarayıcıda saklanır.</p>
          </div>

          <LegalFooterNote compact />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#FBF7F0] px-4 py-6 text-[#1E2430] sm:px-6 lg:py-10">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl px-2 text-sm font-semibold text-[#4C5564] hover:text-[#1E2430]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Geri
          </button>
          <span className="font-mono-num text-xs font-semibold text-[#6B7380]">
            Soru {step} / 5
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE2D3]">
          <div
            className="h-full rounded-full bg-[#1E2430] transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>

        <div className="mt-7 rounded-3xl bg-[#FFFFFF] p-5 sm:p-8">
          {step === 1 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1E2430]">
                Hangi şehirde yaşıyorsun ve barınma durumun nasıl?
              </h2>
              <p className="mt-1.5 text-sm text-[#566070]">
                Kira ve şehir giderine göre daha gerçekçi öneri verelim.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="onb-name" className="text-xs font-semibold text-[#566070]">
                    Sana nasıl seslenelim? (opsiyonel)
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Örn: Deniz"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="onb-age" className="text-xs font-semibold text-[#566070]">
                    Yaşın
                  </label>
                  <input
                    id="onb-age"
                    type="number"
                    min={18}
                    max={35}
                    value={profile.age}
                    onChange={(e) => setProfile((p) => ({ ...p, age: Number(e.target.value) || 18 }))}
                    className={`font-mono-num ${inputClass}`}
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="onb-city" className="text-xs font-semibold text-[#566070]">
                  Şehir
                </label>
                <input
                  id="onb-city"
                  type="text"
                  value={profile.city}
                  onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                  placeholder="Şehir yaz"
                  className={inputClass}
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {POPULAR_CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setProfile((p) => ({ ...p, city }))}
                      className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        profile.city === city
                          ? 'bg-[#D8ECFC] text-[#1E2430]'
                          : 'bg-[#F3EDE2] text-[#566070] hover:text-[#1E2430]'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <p className="text-xs font-semibold text-[#566070]">Barınma durumun</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {HOUSING_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setProfile((p) => ({ ...p, housing: opt }))}
                      className={`min-h-[44px] rounded-2xl px-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                        profile.housing === opt
                          ? 'bg-[#1E2430] text-[#FBF7F0]'
                          : 'bg-[#F3EDE2] text-[#4C5564] hover:text-[#1E2430]'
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
              <h2 className="font-display text-2xl font-bold text-[#1E2430]">
                Aylık yaklaşık gelirin ve zorunlu giderin ne kadar?
              </h2>
              <p className="mt-1.5 text-sm text-[#566070]">
                Kuruşu kuruşuna gerek yok. Gelirin yoksa 0 yazabilirsin.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="onb-income" className="text-xs font-semibold text-[#566070]">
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
                    className={`font-mono-num ${inputClass}`}
                  />
                </div>
                <div>
                  <label htmlFor="onb-fixed" className="text-xs font-semibold text-[#566070]">
                    Zorunlu giderler (kira, fatura, borç)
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
                    className={`font-mono-num ${inputClass}`}
                  />
                </div>
                <div>
                  <label htmlFor="onb-savings" className="text-xs font-semibold text-[#566070]">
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
                    className={`font-mono-num ${inputClass}`}
                  />
                </div>
                <div>
                  <label htmlFor="onb-debt" className="text-xs font-semibold text-[#566070]">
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
                    className={`font-mono-num ${inputClass}`}
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2430]/8 pt-4 text-sm">
                <span className="text-[#566070]">Zorunlu gider sonrası kalan</span>
                <span
                  className={`font-mono-num font-bold ${
                    profile.monthlyNetIncome - profile.fixedExpenses >= 0
                      ? 'text-[#1D6B45]'
                      : 'text-[#A62E2E]'
                  }`}
                >
                  {formatTRY(profile.monthlyNetIncome - profile.fixedExpenses)}
                </span>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1E2430]">
                Şu an seni en çok ne zorluyor?
              </h2>
              <p className="mt-1.5 text-sm text-[#566070]">
                Bir ana başlık seç; diğerlerine içeride istediğin zaman bakabilirsin.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {CHALLENGE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setProfile((p) => ({ ...p, mainChallenge: opt }))}
                    className={`min-h-[48px] rounded-2xl px-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                      profile.mainChallenge === opt
                        ? 'bg-[#1E2430] text-[#FBF7F0]'
                        : 'bg-[#F3EDE2] text-[#4C5564] hover:text-[#1E2430]'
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
              <h2 className="font-display text-2xl font-bold text-[#1E2430]">
                En güçlü olduğunu düşündüğün beceriler?
              </h2>
              <p className="mt-1.5 text-sm text-[#566070]">
                Büyük unvanlar değil, gerçekten elinden gelen şeyleri seç (en fazla 6 tane).
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {SUGGESTED_SKILLS.map((skill) => {
                  const selected = profile.skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`min-h-[40px] rounded-2xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[#D8F0E1] text-[#1E2430]'
                          : 'bg-[#F3EDE2] text-[#4C5564] hover:text-[#1E2430]'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex gap-2">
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
                  className="min-h-[44px] flex-1 rounded-2xl bg-[#FBF7F0] px-4 text-sm text-[#1E2430] placeholder:text-[#7A828F]"
                />
                <button
                  type="button"
                  onClick={addCustomSkill}
                  className="min-h-[44px] rounded-2xl bg-[#F3EDE2] px-4 text-sm font-semibold text-[#1E2430] hover:bg-[#FAF1B6] whitespace-nowrap"
                >
                  Ekle
                </button>
              </div>

              {profile.skills.length > 0 && (
                <p className="mt-4 text-xs text-[#6B7380]">
                  Seçilenler:{' '}
                  <span className="font-semibold text-[#1E2430]">
                    {profile.skills.join(' · ')}
                  </span>
                </p>
              )}
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1E2430]">
                Önümüzdeki 6 ayda tek ana hedefin ne?
              </h2>
              <p className="mt-1.5 text-sm text-[#566070]">
                Abartılı olmasın. Gerçekten işine yarayacak sade bir cümle yeter.
              </p>

              <textarea
                rows={4}
                value={profile.sixMonthGoal}
                onChange={(e) => setProfile((p) => ({ ...p, sixMonthGoal: e.target.value }))}
                placeholder="Örn: İşimi bırakmadan daha iyi bir pozisyona geçmek ve 2 aylık kenar parası yapmak."
                className="mt-5 w-full rounded-2xl bg-[#FBF7F0] p-4 text-sm leading-relaxed text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#1E2430]/15"
              />

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="onb-cur-role" className="text-xs font-semibold text-[#566070]">
                    Mevcut iş / bölüm (opsiyonel)
                  </label>
                  <input
                    id="onb-cur-role"
                    type="text"
                    value={profile.currentRole}
                    onChange={(e) => setProfile((p) => ({ ...p, currentRole: e.target.value }))}
                    placeholder="Örn: Öğrenci / Destek Uzmanı"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="onb-target-role" className="text-xs font-semibold text-[#566070]">
                    Hedeflediğin alan (opsiyonel)
                  </label>
                  <input
                    id="onb-target-role"
                    type="text"
                    value={profile.targetRole}
                    onChange={(e) => setProfile((p) => ({ ...p, targetRole: e.target.value }))}
                    placeholder="Örn: Dijital Pazarlama"
                    className={inputClass}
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
                  className="min-h-[40px] text-xs font-semibold text-[#235D8F] underline underline-offset-4"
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
                subtitle="30 günlük küçük başlangıç adımları çıkarılıyor."
              />
            </div>
          )}

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#1E2430]/8 pt-5">
            <button
              type="button"
              onClick={onUseDemo}
              className="min-h-[44px] text-xs font-semibold text-[#6B7380] underline underline-offset-4 hover:text-[#1E2430] whitespace-nowrap"
            >
              Örnek profili kullan
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={validateAndNext}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-6 text-sm font-semibold text-[#FBF7F0] hover:bg-[#313A4B] disabled:opacity-50 whitespace-nowrap"
            >
              {step === 5 ? 'Özetimi çıkar' : 'Devam et'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
