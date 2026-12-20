import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Clock,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react';
import type { DecisionResponse, UserProfile } from '../types/rota';
import { rotaApi } from '../lib/api';
import { detectCrisisSignals } from '../lib/crisis';
import { formatTRY } from '../lib/storage';
import {
  CrisisAlertCard,
  ErrorBanner,
  LegalFooterNote,
  LoadingPanel,
  RiskIndicator,
  TimingText,
} from './ui/RotaPrimitives';

const SAMPLE_QUESTIONS = [
  'İşimden istifa etmeli miyim?',
  'Kariyer değiştirmek için geç mi kaldım?',
  'Borçla araba almak mantıklı mı?',
  'Evlilik için ne kadar para gerekir?',
  'Ek gelir elde etmek için ne yapabilirim?',
  'Bu iş teklifini kabul etmeli miyim?',
  'Üniversite okumaya devam etmeli miyim?',
  'Askerlikten önce iş değiştirmek mantıklı mı?',
  'CV’im neden iş bulmuyor?',
  'Paramı nasıl yönetmeliyim?',
  'Kendimi sürekli başarısız hissediyorum, ne yapmalıyım?',
];

export function AskView({
  profile,
  decisions,
  onSaveDecision,
  onDeleteDecision,
  onAdoptWeeklySteps,
}: {
  profile: UserProfile;
  decisions: DecisionResponse[];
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

  const activeDecision = decisions.find((d) => d.id === selectedId) || decisions[0] || null;
  const localCrisisWarning = detectCrisisSignals(question);

  const submitQuestion = async (rawQuestion: string, displayOverride?: string) => {
    const trimmed = rawQuestion.trim();
    if (trimmed.length < 4) {
      setError('Daha net bir değerlendirme için sorunu birkaç kelimeyle açıkla.');
      return;
    }

    setLoading(true);
    setError(null);
    setAdoptedNotice(false);
    try {
      const historyContext = decisions.slice(0, 5).map((d) => d.question);
      const result = await rotaApi.decide(trimmed, profile, historyContext);
      onSaveDecision(
        displayOverride ? { ...result, question: displayOverride } : result
      );
      setSelectedId(result.id);
      setQuestion('');
      setFollowUpReply('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yanıt alınamadı.');
    } finally {
      setLoading(false);
    }
  };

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
      <header>
        <p className="text-xs font-medium text-orange-400">Bana Sor · Karar Motoru</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          Şu an ne yapmalıyım?
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          Profilindeki gerçek koşulları (gelir {formatTRY(profile.monthlyNetIncome)} · birikim{' '}
          {formatTRY(profile.cashSavings)} · {profile.city} · {profile.housing}) dikkate alarak
          net, dolambaçsız ve riskleri gösteren bir yanıt al.
        </p>
      </header>

      {/* Input Card */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
        <label htmlFor="ask-input" className="sr-only">
          Karar sorusu
        </label>
        <textarea
          id="ask-input"
          rows={3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Örn: İşimden ayrılmayı düşünüyorum ama 1 ay kira tamponum var. Şu an istifa etmem mantıklı mı?"
          className="w-full rounded-xl border border-slate-700/80 bg-[#070B14] p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
        />

        {localCrisisWarning && (
          <div className="mt-4">
            <CrisisAlertCard />
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-400">
            Kısa yanıt · Gerçeklik kontrolü · Risk seviyesi · 3 somut adım
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => void submitQuestion(question)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-400 disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Değerlendir
          </button>
        </div>

        {/* Sample Prompts */}
        <div className="mt-5 border-t border-slate-800/70 pt-4">
          <p className="text-xs text-slate-400 mb-2.5">Hızlı örnek sorular</p>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
            {SAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuestion(q)}
                className="min-h-[38px] shrink-0 rounded-xl border border-slate-800 bg-[#070B14] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={() => void submitQuestion(question)} />}
      {loading && (
        <LoadingPanel
          title="Koşullarına göre karar analizi hazırlanıyor..."
          subtitle="Gelir-gider dengen, risk seviyesi ve haftalık adımlar hesaplanıyor."
        />
      )}

      {/* Active Result + History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {activeDecision ? (
            <article className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  {activeDecision.detectedTheme} ·{' '}
                  {new Date(activeDecision.createdAt).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <RiskIndicator level={activeDecision.riskLevel} />
              </div>

              <p className="text-sm font-medium text-slate-400 border-b border-slate-800/70 pb-4">
                “{activeDecision.question}”
              </p>

              {activeDecision.isCrisis && (
                <CrisisAlertCard
                  customMessage={activeDecision.crisisGuidance?.message}
                  customSteps={activeDecision.crisisGuidance?.immediateSteps}
                />
              )}

              {/* 1. Short & Clear Decision */}
              <section>
                <h2 className="text-xs font-semibold text-orange-400">1. Kısa ve net karar</h2>
                <p className="mt-2 font-display text-xl font-bold leading-snug text-slate-50">
                  {activeDecision.shortDecision}
                </p>
              </section>

              {/* 2. Reality Check */}
              <section className="border-t border-slate-800/70 pt-5">
                <h2 className="text-xs font-semibold text-sky-400">2. Gerçeklik kontrolü</h2>
                <div className="mt-3 divide-y divide-slate-800/60">
                  {activeDecision.realityCheck.map((item, idx) => (
                    <div key={idx} className="grid gap-1 py-2.5 sm:grid-cols-12 sm:gap-4">
                      <span className="text-xs font-semibold text-slate-200 sm:col-span-4">
                        {item.factor}
                      </span>
                      <p className="text-sm leading-relaxed text-slate-300 sm:col-span-8">
                        {item.assessment}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3. Risk Level */}
              <section className="border-t border-slate-800/70 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold text-slate-400">3. Risk seviyesi</h2>
                  <RiskIndicator level={activeDecision.riskLevel} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {activeDecision.riskReason}
                </p>
              </section>

              {/* 4. Weekly 3 Steps */}
              <section className="border-t border-slate-800/70 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold text-emerald-400">
                    4. Bu hafta yapılacak 3 adım
                  </h2>
                  <button
                    type="button"
                    onClick={handleAdopt}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#141D33] px-3 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
                    {adoptedNotice ? 'Ana sayfaya eklendi' : 'Ana sayfama aktar'}
                  </button>
                </div>
                <ol className="mt-3 space-y-3">
                  {activeDecision.weeklySteps.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-xl bg-[#070B14] p-3.5 border border-slate-800/70"
                    >
                      <span className="font-mono-num text-xs font-semibold text-orange-400 mt-0.5">
                        0{idx + 1}.
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100">{step.title}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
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
              <section className="border-t border-slate-800/70 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold text-slate-400">
                    5. Beklemek mi, harekete geçmek mi?
                  </h2>
                  <TimingText verdict={activeDecision.timingVerdict} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {activeDecision.timingReason}
                </p>
              </section>

              {/* Specialist Note if any */}
              {activeDecision.specialistNote && (
                <section className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-4 text-xs leading-relaxed text-amber-200/90">
                  <span className="font-semibold text-amber-300">Uzman / resmi teyit notu: </span>
                  {activeDecision.specialistNote}
                </section>
              )}

              {/* 6. Single Follow-Up Question */}
              <section className="border-t border-slate-800/70 pt-5">
                <h2 className="text-xs font-semibold text-violet-300">
                  6. Yanıtı netleştirmek için tek soru
                </h2>
                <p className="mt-2 text-base font-medium text-slate-100">
                  {activeDecision.followUpQuestion}
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={followUpReply}
                    onChange={(e) => setFollowUpReply(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleFollowUp();
                    }}
                    placeholder="Kısa cevabını yaz..."
                    className="min-h-[44px] flex-1 rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={loading || !followUpReply.trim()}
                    onClick={handleFollowUp}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/15 px-4 text-sm font-semibold text-violet-200 hover:bg-violet-500/25 disabled:opacity-40 whitespace-nowrap"
                  >
                    Devam et
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </section>
            </article>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800/80 bg-[#0E1526] px-6 py-12 text-center">
              <MessageSquare className="h-8 w-8 text-slate-600" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-semibold text-slate-200">
                Henüz bir soru sormadın
              </p>
              <p className="mt-1 max-w-md text-sm text-slate-400">
                Yukarıdaki kutuya kafanı kurcalayan gerçek bir karar yaz ya da hazır sorulardan
                birine dokunup başla.
              </p>
            </div>
          )}
        </div>

        {/* History Sidebar */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
            <h2 className="font-display text-base font-semibold text-slate-50">
              Karar geçmişin
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {decisions.length} kayıt · Bu cihazda saklanır
            </p>
            {decisions.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">Sorduğun kararlar burada listelenir.</p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-800/70">
                {decisions.map((item) => {
                  const selected = activeDecision?.id === item.id;
                  return (
                    <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(item.id);
                            setAdoptedNotice(false);
                          }}
                          className={`min-h-[44px] flex-1 text-left transition-colors ${
                            selected ? 'text-orange-300' : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <p className="line-clamp-2 text-sm font-medium leading-snug">
                            {item.question}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.riskLevel} · {item.timingVerdict}
                          </p>
                        </button>
                        <button
                          type="button"
                          aria-label="Kararı sil"
                          onClick={() => handleDelete(item.id)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-rose-400"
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

      <LegalFooterNote />
    </div>
  );
}
