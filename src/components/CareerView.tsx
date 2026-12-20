import React, { useState } from 'react';
import { Check, Copy, Send } from 'lucide-react';
import type { CareerRoadmap, UserProfile } from '../types/rota';
import { rotaApi } from '../lib/api';
import {
  ErrorBanner,
  ImageWithFallback,
  LegalFooterNote,
  LoadingPanel,
} from './ui/RotaPrimitives';

const ILLUS_CAREER = '/src/assets/images/rota_illus_career_1797786152563.jpg';

const CAREER_TOPICS = [
  'Kariyer değişimi',
  'Kariyer hedefi belirleme',
  'Meslek ve sektör karşılaştırma',
  'Beceri analizi',
  '30/60/90 günlük gelişim planı',
  'Ek gelir fikirleri',
  'İş görüşmesine hazırlık',
  'Maaş pazarlığı',
  'İşten ayrılma kararı',
  'İş yerinde iletişim',
  'Profesyonel network oluşturma',
];

export function CareerView({
  profile,
  roadmaps,
  onSaveRoadmap,
}: {
  profile: UserProfile;
  roadmaps: CareerRoadmap[];
  onSaveRoadmap: (roadmap: CareerRoadmap) => void;
}) {
  const [topic, setTopic] = useState(CAREER_TOPICS[0]);
  const [goalDetail, setGoalDetail] = useState(
    profile.targetRole ? `${profile.targetRole} alanına geçmek istiyorum.` : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const activeRoadmap = roadmaps[activeIdx] || roadmaps[0] || null;

  const generateRoadmap = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await rotaApi.career(topic, goalDetail, profile);
      onSaveRoadmap(result);
      setActiveIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kariyer planı oluşturulamadı.');
    } finally {
      setLoading(false);
    }
  };

  const copyTemplate = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex items-center gap-4">
        <ImageWithFallback
          src={ILLUS_CAREER}
          alt="Yol ayrımı ve sırt çantası illüstrasyonu"
          className="h-16 w-16 shrink-0 rounded-2xl sm:h-[72px] sm:w-[72px]"
          fallbackBg="bg-[#D8F0E1]"
        />
        <div>
          <p className="text-xs font-semibold text-[#1D6B45]">Kariyer yönü</p>
          <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-[#1E2430] sm:text-3xl">
            Hızlı nakit ile uzun vadeli sıçramayı ayır.
          </h1>
          <p className="mt-1 text-sm text-[#566070]">
            İki net kulvar: hemen nefes aldıran ek gelir ve 3–12 aylık gerçekçi geçiş.
          </p>
        </div>
      </header>

      {/* Builder Form */}
      <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
        <div>
          <p className="text-xs font-semibold text-[#566070]">Hangi başlığa bakalım?</p>
          <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
            {CAREER_TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className={`min-h-[40px] shrink-0 rounded-2xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  topic === t
                    ? 'bg-[#D8F0E1] text-[#1E2430]'
                    : 'bg-[#F3EDE2] text-[#4C5564] hover:text-[#1E2430]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="career-detail" className="text-xs font-semibold text-[#566070]">
            Durumunu kısaca anlat (haftada kaç saat ayırabilirsin?)
          </label>
          <textarea
            id="career-detail"
            rows={3}
            value={goalDetail}
            onChange={(e) => setGoalDetail(e.target.value)}
            placeholder="Örn: Dijital pazarlamaya geçmek istiyorum, akşamları haftada 5 saat ayırabilirim."
            className="mt-1.5 w-full rounded-2xl bg-[#FBF7F0] p-4 text-sm text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#1D6B45]/25"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#6B7380]">
            Becerilerin:{' '}
            {profile.skills.length > 0 ? profile.skills.join(' · ') : 'Profilden ekleyebilirsin'}
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => void generateRoadmap()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-6 text-sm font-semibold text-[#FBF7F0] transition-colors hover:bg-[#313A4B] disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Yol haritası çıkar
          </button>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={() => void generateRoadmap()} />}
      {loading && (
        <LoadingPanel
          title="Kariyer planın iki kulvarda hazırlanıyor..."
          subtitle="Hızlı nakit köprüsü ve 30/60/90 günlük adımlar çıkarılıyor."
        />
      )}

      {roadmaps.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {roadmaps.map((rm, idx) => (
            <button
              key={rm.createdAt + idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`min-h-[38px] shrink-0 rounded-2xl px-3.5 text-xs font-semibold whitespace-nowrap ${
                idx === activeIdx
                  ? 'bg-[#1E2430] text-[#FBF7F0]'
                  : 'bg-[#F3EDE2] text-[#566070] hover:text-[#1E2430]'
              }`}
            >
              {rm.topic}
            </button>
          ))}
        </div>
      )}

      {activeRoadmap ? (
        <div className="space-y-5">
          {/* Summary */}
          <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7380]">
              <span className="font-semibold text-[#1D6B45]">{activeRoadmap.topic}</span>
              <span>
                {new Date(activeRoadmap.createdAt).toLocaleDateString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
            </div>
            <p className="text-[15px] leading-relaxed text-[#1E2430]">{activeRoadmap.summary}</p>
            <div className="border-t border-[#1E2430]/8 pt-3">
              <p className="text-xs text-[#6B7380]">Bakabileceğin roller</p>
              <p className="mt-1 text-sm font-semibold text-[#1E2430]">
                {activeRoadmap.targetPositions.join('  ·  ')}
              </p>
            </div>
            <p className="rounded-2xl bg-[#FAF1B6]/70 p-3.5 text-xs leading-relaxed text-[#4C4829]">
              <span className="font-bold text-[#1E2430]">Gerçeklik notu: </span>
              {activeRoadmap.realityNote}
            </p>
          </section>

          {/* Two Lanes */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-3xl bg-[#FCE2DA]/65 p-5 sm:p-6">
              <p className="text-xs font-semibold text-[#B84A2C]">Kulvar 1 · Kısa vade</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#1E2430]">
                Hızlı nakit köprüsü
              </h2>
              <p className="mt-0.5 text-xs text-[#5A312A]">
                Şu anki gider baskısını azaltabilecek gerçekçi işler
              </p>
              <div className="mt-4 divide-y divide-[#1E2430]/10">
                {activeRoadmap.quickCashBridge.map((item, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#1E2430]">{item.title}</h3>
                      <span className="font-mono-num text-xs font-semibold text-[#B84A2C]">
                        {item.timeToFirstIncome}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[#3D4554]">
                      {item.realisticStart}
                    </p>
                    <p className="mt-1 text-xs text-[#6A352C]">Dikkat: {item.warning}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl bg-[#D8F0E1]/75 p-5 sm:p-6">
              <p className="text-xs font-semibold text-[#1D6B45]">Kulvar 2 · 3–12 ay</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#1E2430]">
                Orta vadeli sıçrama
              </h2>
              <p className="mt-0.5 text-xs text-[#265039]">
                30 / 60 / 90 günlük aşamalı geçiş planı
              </p>
              <div className="mt-4 divide-y divide-[#1E2430]/10">
                {activeRoadmap.midTermLeap.map((phase, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                    <p className="font-mono-num text-xs font-bold text-[#1D6B45]">{phase.phase}</p>
                    <h3 className="mt-0.5 text-sm font-bold text-[#1E2430]">{phase.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#2C3A33]">
                      {phase.concreteAction}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-[#1E2430]">
                Eksik beceriler
              </h2>
              <div className="mt-4 divide-y divide-[#1E2430]/8">
                {activeRoadmap.skillGaps.map((g, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-[#1E2430]">{g.skill}</span>
                      <span className="text-xs font-medium text-[#6B7380]">{g.priority}</span>
                    </div>
                    <p className="mt-1 text-sm text-[#434954]">{g.howToBuild}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1E2430]">
                  Bu hafta yapılacaklar
                </h2>
                <ol className="mt-3 space-y-2.5">
                  {activeRoadmap.firstWeekSteps.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="font-mono-num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D8F0E1] text-xs font-bold text-[#1D6B45]">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-[#1E2430]">{s.step}</p>
                        <p className="text-xs text-[#6B7380]">{s.duration}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-[#1E2430]/8 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#566070]">Örnek tanışma mesajı</p>
                  <button
                    type="button"
                    onClick={() => void copyTemplate(activeRoadmap.outreachTemplate)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#F3EDE2] px-3 text-xs font-semibold text-[#1E2430] hover:bg-[#FAF1B6]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                </div>
                <p className="mt-2 rounded-2xl bg-[#FBF7F0] p-4 text-sm leading-relaxed text-[#3D4554]">
                  {activeRoadmap.outreachTemplate}
                </p>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-[#F3EDE2] px-6 py-10 text-center">
          <p className="font-display text-lg font-bold text-[#1E2430]">
            İlk kariyer haritanı çıkaralım.
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#566070]">
            Yukarıdan bir başlık seçip durumunu kısaca yaz; hem hızlı nakit köprüsünü hem 3–12
            aylık geçiş planını çıkaralım.
          </p>
        </div>
      )}

      <LegalFooterNote compact />
    </div>
  );
}
