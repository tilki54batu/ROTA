import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Clock,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { DecisionResponse, UserProfile } from '../types/rota';
import { rotaApi } from '../lib/api';
import { detectCrisisSignals } from '../lib/crisis';
import {
  CrisisAlertCard,
  ErrorBanner,
  ImageWithFallback,
  LegalFooterNote,
  LoadingPanel,
  RiskIndicator,
  TimingText,
} from './ui/RotaPrimitives';

const ILLUS_TALK = '/src/assets/images/rota_illus_talk_1797786153148.jpg';

const SAMPLE_QUESTIONS = [
  'İşimden istifa etmeli miyim?',
  'Kariyer değiştirmek için geç mi kaldım?',
  'Borçla araba almak mantıklı mı?',
  'Evlilik için ne kadar para gerekir?',
  'Ek gelir elde etmek için ne yapabilirim?',
  'Bu iş teklifini kabul etmeli miyim?',
  'Askerlikten önce iş değiştirmek mantıklı mı?',
  'CV’im neden iş bulmuyor?',
];

export function AskView({
  profile,
  decisions,
  pendingPrompt,
  onConsumePendingPrompt,
  onSaveDecision,
  onDeleteDecision,
  onAdoptWeeklySteps,
}: {
  profile: UserProfile;
  decisions: DecisionResponse[];
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onSaveDecision: (decision: DecisionResponse) => void;
  onDeleteDecision: (id: string) => void;
  onAdoptWeeklySteps: (steps: Array<{ title: string; duration: string; cost: string }>) => void;
}) {
  const [question, setQuestion] = useState('');
  const [followUpReply, setFollowUpReply] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(decisions[0]?.id || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adoptedNotice, setAdoptedNotice] = useState(false);
  const lastConsumedRef = useRef<string | null>(null);

  const activeDecision = decisions.find((d) => d.id === selectedId) || decisions[0] || null;
  const localCrisisWarning = detectCrisisSignals(question);

  const submitQuestion = async (rawQuestion: string, displayOverride?: string) => {
    const trimmed = rawQuestion.trim();
    if (trimmed.length < 4) {
      setError('Daha net bir değerlendirme için sorunu birkaç kelimeyle yaz.');
      return;
    }

    setLoading(true);
    setError(null);
    setAdoptedNotice(false);
    try {
      const historyContext = decisions.slice(0, 5).map((d) => d.question);
      const result = await rotaApi.decide(trimmed, profile, historyContext);
      onSaveDecision(displayOverride ? { ...result, question: displayOverride } : result);
      setSelectedId(result.id);
      setQuestion('');
      setFollowUpReply('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yanıt alınamadı.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt && pendingPrompt !== lastConsumedRef.current) {
      lastConsumedRef.current = pendingPrompt;
      setQuestion(pendingPrompt);
      onConsumePendingPrompt?.();
      void submitQuestion(pendingPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const handleFollowUp = () => {
    if (!activeDecision || !followUpReply.trim()) return;
    const reply = followUpReply.trim();
    const combined = `Önceki soru: "${activeDecision.question}" | Takip sorusu: "${activeDecision.followUpQuestion}" | Kullanıcının yanıtı: "${reply}"`;
    void submitQuestion(combined, reply);
  };

  const handleDelete = (id: string) => {
    onDeleteDecision(id);
    if (selectedId === id) {
      const next = decisions.find((d) => d.id !== id);
      setSelectedId(next ? next.id : null);
    }
  };

  const handleAdopt = () => {
    if (!activeDecision || activeDecision.weeklySteps.length === 0) return;
    onAdoptWeeklySteps(activeDecision.weeklySteps);
    setAdoptedNotice(true);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <header className="flex items-center gap-4">
        <ImageWithFallback
          src={ILLUS_TALK}
          alt="Konuşma balonları illüstrasyonu"
          className="h-16 w-16 shrink-0 rounded-2xl sm:h-[72px] sm:w-[72px]"
          fallbackBg="bg-[#FAF1B6]"
        />
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E2430] sm:text-3xl">
            Bugün neyi çözmeye çalışıyoruz?
          </h1>
          <p className="mt-1 text-sm text-[#566070]">
            Aklındakini düz yaz. Cebine, enerjine ve gerçek koşullarına bakıp net konuşalım.
          </p>
        </div>
      </header>

      {/* Warm Input Card */}
      <section className="rounded-3xl bg-[#FFFFFF] p-4 shadow-[0_2px_16px_rgba(30,36,48,0.04)] sm:p-5">
        <label htmlFor="ask-input" className="sr-only">
          Karar sorusu
        </label>
        <div className="relative">
          <textarea
            id="ask-input"
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Örn: İşimden ayrılmayı düşünüyorum ama 1 ay kira param var. Şu an istifa etmem mantıklı mı?"
            className="w-full rounded-2xl bg-[#FBF7F0] p-4 pr-10 text-[15px] leading-relaxed text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#1E2430]/15"
          />
          {question && (
            <button
              type="button"
              aria-label="Yazıyı temizle"
              onClick={() => setQuestion('')}
              className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-xl text-[#7A828F] hover:bg-[#EAE2D3] hover:text-[#1E2430]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {localCrisisWarning && (
          <div className="mt-4">
            <CrisisAlertCard />
          </div>
        )}

        <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#6B7380]">
            {profile.city} · {profile.housing} koşullarına göre değerlendirilir
          </p>
          <button
            type="button"
            disabled={loading || !question.trim()}
            onClick={() => void submitQuestion(question)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-6 py-2.5 text-sm font-semibold text-[#FBF7F0] transition-colors hover:bg-[#313A4B] disabled:opacity-40 whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Konuşalım
          </button>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto border-t border-[#1E2430]/8 pt-3.5 pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuestion(q)}
              className="min-h-[38px] shrink-0 rounded-2xl bg-[#F3EDE2] px-3.5 py-1.5 text-xs font-medium text-[#3D4554] transition-colors hover:bg-[#FAF1B6] hover:text-[#1E2430] whitespace-nowrap"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={question.trim() ? () => void submitQuestion(question) : undefined}
        />
      )}
      {loading && (
        <LoadingPanel
          title="Durumunu tartar gibi bakıyoruz..."
          subtitle="Önce cebimiz ve enerjimiz, sonra gerçekçi 3 adım."
        />
      )}

      {/* Speech-bubble Conversation + Quiet History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {activeDecision ? (
            <div className="space-y-4">
              {/* User speech bubble */}
              <div className="flex justify-end">
                <div className="max-w-[90%] rounded-3xl rounded-br-md bg-[#FAF1B6] px-5 py-3.5 text-[#1E2430]">
                  <p className="text-[15px] font-medium leading-relaxed">
                    {activeDecision.question}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[#554F24]">
                    {activeDecision.detectedTheme} ·{' '}
                    {new Date(activeDecision.createdAt).toLocaleDateString('tr-TR', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>

              {activeDecision.isCrisis && (
                <CrisisAlertCard
                  customMessage={activeDecision.crisisGuidance?.message}
                  customSteps={activeDecision.crisisGuidance?.immediateSteps}
                />
              )}

              {/* ROTA friendly reply bubble */}
              <article className="rounded-3xl rounded-tl-md bg-[#FFFFFF] p-5 sm:p-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1E2430]">ROTA</span>
                  <RiskIndicator level={activeDecision.riskLevel} />
                </div>

                {/* 1. Short Decision */}
                <section>
                  <p className="text-xs font-semibold text-[#6B7380]">Kısa ve net cevap</p>
                  <p className="mt-1.5 font-display text-xl font-bold leading-snug text-[#1E2430]">
                    {activeDecision.shortDecision}
                  </p>
                </section>

                {/* 2. Reality Check */}
                <section className="border-t border-[#1E2430]/8 pt-5">
                  <p className="text-xs font-semibold text-[#235D8F]">Önce gerçekler</p>
                  <div className="mt-3 space-y-3">
                    {activeDecision.realityCheck.map((item, idx) => (
                      <div key={idx} className="grid gap-0.5 sm:grid-cols-12 sm:gap-3">
                        <span className="text-xs font-bold text-[#1E2430] sm:col-span-4">
                          {item.factor}
                        </span>
                        <p className="text-sm leading-relaxed text-[#434954] sm:col-span-8">
                          {item.assessment}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 3. Risk Explanation */}
                <section className="rounded-2xl bg-[#FBF7F0] p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#566070]">Risk durumu</p>
                    <RiskIndicator level={activeDecision.riskLevel} />
                  </div>
                  <p className="text-sm leading-relaxed text-[#3D4554]">
                    {activeDecision.riskReason}
                  </p>
                </section>

                {/* 4. This Week's 3 Small Steps */}
                <section className="border-t border-[#1E2430]/8 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1D6B45]">
                      Bu hafta sadece 3 küçük adım
                    </p>
                    <button
                      type="button"
                      onClick={handleAdopt}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl bg-[#D8F0E1] px-3.5 text-xs font-semibold text-[#1E2430] hover:bg-[#C6E8D4] whitespace-nowrap"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      {adoptedNotice ? 'Ana sayfaya eklendi' : 'Ana sayfama al'}
                    </button>
                  </div>
                  <ol className="mt-3 space-y-2.5">
                    {activeDecision.weeklySteps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 rounded-2xl bg-[#FBF7F0] p-3.5"
                      >
                        <span className="font-mono-num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D8F0E1] text-xs font-bold text-[#1D6B45]">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#1E2430]">{step.title}</p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6B7380]">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {step.duration} · {step.cost}
                            </span>
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>

                {/* 5. Wait or Act */}
                <section className="border-t border-[#1E2430]/8 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#566070]">Şimdi mi, bekleyelim mi?</p>
                    <TimingText verdict={activeDecision.timingVerdict} />
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#434954]">
                    {activeDecision.timingReason}
                  </p>
                </section>

                {activeDecision.specialistNote && (
                  <section className="rounded-2xl bg-[#FAF1B6]/70 p-4 text-xs leading-relaxed text-[#4C4829]">
                    <span className="font-bold text-[#1E2430]">Küçük hatırlatma: </span>
                    {activeDecision.specialistNote}
                  </section>
                )}

                {/* 6. Follow-up question */}
                <section className="rounded-2xl bg-[#D8ECFC]/55 p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#235D8F]">Devam etmek istersen</p>
                  <p className="text-[15px] font-semibold leading-snug text-[#1E2430]">
                    {activeDecision.followUpQuestion}
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={followUpReply}
                      onChange={(e) => setFollowUpReply(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFollowUp();
                      }}
                      placeholder="Kısa cevabını yaz..."
                      className="min-h-[44px] flex-1 rounded-2xl bg-white px-4 text-sm text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#235D8F]/25"
                    />
                    <button
                      type="button"
                      disabled={loading || !followUpReply.trim()}
                      onClick={handleFollowUp}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#1E2430] px-5 text-sm font-semibold text-[#FBF7F0] disabled:opacity-40 whitespace-nowrap"
                    >
                      Gönder
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </section>
              </article>
            </div>
          ) : (
            <div className="rounded-3xl bg-[#F3EDE2] px-6 py-10 text-center">
              <p className="font-display text-lg font-bold text-[#1E2430]">
                İlk mesajını bekliyorum.
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#566070]">
                Uzun uzun düşünmene gerek yok. Aklındaki cümleyi olduğu gibi yaz; birlikte
                parçalara ayıralım.
              </p>
            </div>
          )}
        </div>

        {/* Past Conversations */}
        <aside className="lg:col-span-4">
          <div className="rounded-3xl bg-[#F3EDE2] p-5">
            <h2 className="font-display text-base font-bold text-[#1E2430]">Önceki konuşmalar</h2>
            <p className="mt-0.5 text-xs text-[#6B7380]">
              {decisions.length} kayıt · Sadece bu cihazda
            </p>
            {decisions.length === 0 ? (
              <p className="mt-4 text-sm text-[#6B7380]">
                Sorduğun şeyler burada durur, istediğin zaman geri dönebilirsin.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1E2430]/8">
                {decisions.map((item) => {
                  const selected = activeDecision?.id === item.id;
                  return (
                    <li key={item.id} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(item.id);
                            setAdoptedNotice(false);
                          }}
                          className={`min-h-[44px] flex-1 rounded-xl px-2 py-1 text-left transition-colors ${
                            selected
                              ? 'bg-white text-[#1E2430]'
                              : 'text-[#434954] hover:bg-white/60 hover:text-[#1E2430]'
                          }`}
                        >
                          <p className="line-clamp-2 text-sm font-medium leading-snug">
                            {item.question}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6B7380]">
                            {item.riskLevel} · {item.timingVerdict}
                          </p>
                        </button>
                        <button
                          type="button"
                          aria-label="Kararı sil"
                          onClick={() => handleDelete(item.id)}
                          className="mt-1 flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-[#7A828F] hover:bg-[#FCE2DA] hover:text-[#B84A2C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <LegalFooterNote compact />
    </div>
  );
}
