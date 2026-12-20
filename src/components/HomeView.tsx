import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Plus,
  Send,
  Trash2,
  Wind,
} from 'lucide-react';
import type {
  MoodType,
  NavSection,
  PlanSubView,
  RotaState,
} from '../types/rota';
import { ImageWithFallback, LegalFooterNote } from './ui/RotaPrimitives';

const ILLUS_MONEY = '/src/assets/images/rota_illus_money_1797786154256.jpg';
const ILLUS_CAREER = '/src/assets/images/rota_illus_career_1797786152563.jpg';
const ILLUS_CALM = '/src/assets/images/rota_illus_calm_1797786150915.jpg';
const ILLUS_TALK = '/src/assets/images/rota_illus_talk_1797786153148.jpg';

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

export function HomeView({
  state,
  onNavigate,
  onOpenPlanSubView,
  onSubmitPrompt,
  onToggleStep,
  onAddStep,
  onDeleteStep,
  onMoodChange,
}: {
  state: RotaState;
  onNavigate: (section: NavSection) => void;
  onOpenPlanSubView: (subView: PlanSubView) => void;
  onSubmitPrompt: (text: string) => void;
  onToggleStep: (stepId: string) => void;
  onAddStep: (title: string) => void;
  onDeleteStep: (stepId: string) => void;
  onMoodChange: (mood: MoodType) => void;
}) {
  const [prompt, setPrompt] = useState('');
  const [newStep, setNewStep] = useState('');
  const [showAddStep, setShowAddStep] = useState(false);

  const { profile, weeklySteps } = state;
  const completedSteps = weeklySteps.filter((s) => s.done).length;

  const handlePromptSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) return;
    onSubmitPrompt(trimmed);
    setPrompt('');
  };

  const submitQuickStep = () => {
    if (!newStep.trim()) return;
    onAddStep(newStep);
    setNewStep('');
    setShowAddStep(false);
  };

  const choices = [
    {
      id: 'money',
      label: 'Para konusunda kafam karışık',
      sub: 'Önce cebimizi kontrol edelim',
      bg: 'bg-[#D8ECFC]',
      subColor: 'text-[#2C4B68]',
      img: ILLUS_MONEY,
      alt: 'Cüzdan ve kahve illüstrasyonu',
      onClick: () => onOpenPlanSubView('money'),
    },
    {
      id: 'career',
      label: 'Kariyerimde ne yapacağımı bilmiyorum',
      sub: 'Küçük, gerçekçi bir yön seçelim',
      bg: 'bg-[#D8F0E1]',
      subColor: 'text-[#265039]',
      img: ILLUS_CAREER,
      alt: 'Yol ayrımı ve sırt çantası illüstrasyonu',
      onClick: () => onOpenPlanSubView('career'),
    },
    {
      id: 'calm',
      label: 'Kafam çok dolu',
      sub: 'Şu an karar vermek zorunda değilsin',
      bg: 'bg-[#FCE2DA]',
      subColor: 'text-[#6A352C]',
      img: ILLUS_CALM,
      alt: 'Nefes alan sakin karakter illüstrasyonu',
      onClick: () => onNavigate('calm'),
    },
    {
      id: 'talk',
      label: 'Sadece biriyle konuşmak istiyorum',
      sub: 'Bugün neyi çözmeye çalışıyoruz?',
      bg: 'bg-[#FAF1B6]',
      subColor: 'text-[#554F24]',
      img: ILLUS_TALK,
      alt: 'Konuşma balonları ve defter illüstrasyonu',
      onClick: () => onNavigate('ask'),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-8">
      {/* 1. Warm Greeting & Calm Opening */}
      <section className="space-y-2 pt-1">
        <h1 className="font-display text-[clamp(1.9rem,4.5vw,2.6rem)] font-bold leading-[1.12] tracking-tight text-[#1E2430] [text-wrap:balance]">
          {profile.name ? `ROTA’ya hoş geldin, ${profile.name}.` : 'ROTA’ya hoş geldin.'}
        </h1>
        <p className="max-w-2xl text-[15px] leading-relaxed text-[#4C5564] sm:text-base">
          Hayatını bir gecede düzeltmeye çalışmayacağız. Önce kafandaki düğümü bulacağız,
          sonra bugün atabileceğin en küçük adımı seçeceğiz.
        </p>
      </section>

      {/* 2. The One Main Question + 4 Big Illustrated Choices */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#1E2430] sm:text-2xl">
          Bugün neye ihtiyacın var?
        </h2>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {choices.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`group flex min-h-[120px] items-center gap-4 rounded-3xl ${item.bg} p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985] sm:p-5`}
            >
              <ImageWithFallback
                src={item.img}
                alt={item.alt}
                className="h-20 w-20 shrink-0 rounded-2xl sm:h-[88px] sm:w-[88px]"
                fallbackBg={item.bg}
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-display text-base font-bold leading-snug text-[#1E2430] sm:text-[17px]">
                  {item.label}
                </p>
                <p className={`text-xs leading-relaxed ${item.subColor}`}>{item.sub}</p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[#1E2430]/55 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1E2430]"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>

      {/* 3. Single Direct Prompt Box */}
      <section className="space-y-2.5">
        <form
          onSubmit={handlePromptSubmit}
          className="rounded-3xl bg-[#FFFFFF] p-2.5 shadow-[0_2px_16px_rgba(30,36,48,0.05)] sm:p-3"
        >
          <label htmlFor="home-direct-prompt" className="sr-only">
            Doğrudan yaz
          </label>
          <textarea
            id="home-direct-prompt"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handlePromptSubmit();
              }
            }}
            placeholder="Ya da doğrudan yaz: “Şu an en çok canımı sıkan şey...”"
            className="w-full resize-none bg-transparent px-3 pt-2 text-[15px] leading-relaxed text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between gap-3 px-2 pb-1">
            <span className="text-xs text-[#6B7380]">
              Bunu gerçekten istiyor musun, yoksa sadece herkes yaptığı için mi?
            </span>
            <button
              type="submit"
              disabled={!prompt.trim()}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#1E2430] px-5 text-sm font-semibold text-[#FBF7F0] transition-colors hover:bg-[#313A4B] disabled:opacity-35 whitespace-nowrap"
            >
              Konuşalım
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </section>

      {/* 4. This Week's 3 Small Steps */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1E2430] sm:text-xl">
              Bu hafta sadece 3 küçük iş yapıyoruz.
            </h2>
            <p className="mt-0.5 text-xs text-[#566070]">
              Büyük liste yok. Bitirince üstünü çiz, yeter.
            </p>
          </div>
          {weeklySteps.length > 0 && (
            <span className="font-mono-num text-sm font-semibold text-[#1E2430]">
              {completedSteps}/{weeklySteps.length}
            </span>
          )}
        </div>

        <div className="rounded-3xl bg-[#FFFFFF] px-4 py-2 sm:px-6 sm:py-3">
          {weeklySteps.length === 0 ? (
            <p className="py-5 text-sm leading-relaxed text-[#566070]">
              Şu an boş. Yukarıdan bir konu seçip konuştuğumuzda haftalık küçük adımların
              buraya gelecek.
            </p>
          ) : (
            <ul className="divide-y divide-[#1E2430]/8">
              {weeklySteps.map((step) => (
                <li key={step.id} className="flex items-start gap-2 py-3">
                  <button
                    type="button"
                    onClick={() => onToggleStep(step.id)}
                    className="group flex min-h-[44px] flex-1 items-start gap-3 text-left"
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors ${
                        step.done
                          ? 'bg-[#2E8B57] text-white'
                          : 'bg-[#F3EDE2] text-transparent group-hover:bg-[#D8F0E1]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium leading-relaxed transition-colors ${
                          step.done ? 'text-[#7A828F] line-through' : 'text-[#1E2430]'
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B7380]">
                        {step.duration} · {step.cost}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label="Adımı sil"
                    onClick={() => onDeleteStep(step.id)}
                    className="mt-1 flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl text-[#8A92A0] transition-colors hover:bg-[#FCE2DA] hover:text-[#B84A2C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-[#1E2430]/8 py-3">
            {!showAddStep ? (
              <button
                type="button"
                onClick={() => setShowAddStep(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#1E2430] hover:text-[#F06A52]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Kendi küçük işini ekle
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
                  placeholder="Örn: Akşam 15 dk giderlerimi not al"
                  className="min-h-[44px] flex-1 rounded-2xl bg-[#F3EDE2] px-4 text-sm text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#1E2430]/20"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={submitQuickStep}
                    className="min-h-[44px] rounded-2xl bg-[#1E2430] px-4 text-xs font-semibold text-[#FBF7F0] whitespace-nowrap"
                  >
                    Ekle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddStep(false);
                      setNewStep('');
                    }}
                    className="min-h-[44px] rounded-2xl bg-[#F3EDE2] px-3.5 text-xs font-medium text-[#566070] whitespace-nowrap"
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Gentle Mood Selector */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-[#1E2430]">Şu an modun nasıl?</h2>
          <span className="text-xs text-[#6B7380]">Konuşma tonunu buna göre yumuşatıyoruz</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {MOOD_LIST.map((mood) => {
            const active = profile.currentMood === mood;
            return (
              <button
                key={mood}
                type="button"
                onClick={() => onMoodChange(mood)}
                className={`min-h-[40px] rounded-2xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1E2430] text-[#FBF7F0]'
                    : 'bg-[#F3EDE2] text-[#4C5564] hover:bg-[#E9E0D1] hover:text-[#1E2430]'
                }`}
              >
                {mood}
              </button>
            );
          })}
        </div>
      </section>

      {/* 6. Quiet Emergency Brake Link */}
      <section className="flex flex-col items-start justify-between gap-3 rounded-3xl bg-[#FCE2DA] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-base font-bold text-[#1E2430]">
            Her şey üst üste mi geldi?
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#5A312A]">
            Şu an karar vermek zorunda değilsin. 60 saniye yavaşlayalım.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('calm')}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-5 text-sm font-semibold text-[#FBF7F0] transition-colors hover:bg-[#313A4B] whitespace-nowrap"
        >
          <Wind className="h-4 w-4" aria-hidden="true" />
          Kafam Doldu
        </button>
      </section>

      <LegalFooterNote compact />
    </div>
  );
}
