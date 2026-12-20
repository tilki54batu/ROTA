import React, { useState } from 'react';
import { Briefcase, Check, Copy, Send } from 'lucide-react';
import type { CareerRoadmap, UserProfile } from '../types/rota';
import { rotaApi } from '../lib/api';
import {
  ErrorBanner,
  LegalFooterNote,
  LoadingPanel,
} from './ui/RotaPrimitives';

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
      <header>
        <p className="text-xs font-medium text-sky-400">Kariyer Mentörü</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          Kısa vadeli nakit ile uzun vadeli sıçramayı ayır.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          Büyük ve belirsiz kariyer tavsiyeleri yerine iki ayrı kulvar çıkarıyoruz: hemen nefes
          aldıran <span className="text-slate-200">Hızlı Nakit Köprüsü</span> ve 3–12 aylık{' '}
          <span className="text-slate-200">Orta Vadeli Kariyer Sıçraması</span>.
        </p>
      </header>

      {/* Builder Form */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
        <p className="text-xs font-medium text-slate-300">Çalışmak istediğin başlık</p>
        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
          {CAREER_TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={`min-h-[40px] shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                topic === t
                  ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <label htmlFor="career-detail" className="text-xs font-medium text-slate-300">
            Durumunu kısaca anlat (hangi alana geçmek istiyorsun, haftada kaç saat ayırabilirsin?)
          </label>
          <textarea
            id="career-detail"
            rows={3}
            value={goalDetail}
            onChange={(e) => setGoalDetail(e.target.value)}
            placeholder="Örn: Dijital pazarlamaya geçmek istiyorum, şu an müşteri operasyonundayım, akşamları haftada 5 saat ayırabilirim."
            className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070B14] p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            Becerilerin: {profile.skills.length > 0 ? profile.skills.join(' · ') : 'Profilimden ekleyebilirsin'}
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => void generateRoadmap()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-400 disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Yol haritası oluştur
          </button>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={() => void generateRoadmap()} />}
      {loading && (
        <LoadingPanel
          title="Kariyer planın iki kulvarda hazırlanıyor..."
          subtitle="Hızlı nakit köprüsü, beceri analizi ve 30/60/90 günlük adımlar çıkarılıyor."
        />
      )}

      {/* Saved Roadmaps Switcher */}
      {roadmaps.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {roadmaps.map((rm, idx) => (
            <button
              key={rm.createdAt + idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`min-h-[38px] shrink-0 rounded-lg border px-3 text-xs font-medium whitespace-nowrap ${
                idx === activeIdx
                  ? 'border-orange-500/60 bg-orange-500/15 text-orange-200'
                  : 'border-slate-800 bg-[#0E1526] text-slate-400 hover:text-slate-200'
              }`}
            >
              {rm.topic}
            </button>
          ))}
        </div>
      )}

      {activeRoadmap ? (
        <div className="space-y-6">
          {/* Summary */}
          <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>{activeRoadmap.topic}</span>
              <span>
                {new Date(activeRoadmap.createdAt).toLocaleDateString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
            </div>
            <p className="mt-3 text-base leading-relaxed text-slate-100">{activeRoadmap.summary}</p>
            <div className="mt-4 border-t border-slate-800/70 pt-3">
              <p className="text-xs text-slate-400">Hedef pozisyon örnekleri</p>
              <p className="mt-1 text-sm font-medium text-sky-300">
                {activeRoadmap.targetPositions.join('  ·  ')}
              </p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-amber-200/90">
              Gerçeklik notu: {activeRoadmap.realityNote}
            </p>
          </section>

          {/* Two Distinct Lanes */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Lane 1: Quick Cash Bridge */}
            <section className="rounded-2xl border border-orange-500/25 bg-[#0E1526] p-5 sm:p-6">
              <p className="text-xs font-semibold text-orange-400">Kulvar 1 · Kısa vade</p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-50">
                Hızlı Nakit Köprüsü
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Mevcut gider baskısını azaltmak için hızlı gelir üretebilecek seçenekler
              </p>
              <div className="mt-4 divide-y divide-slate-800/70">
                {activeRoadmap.quickCashBridge.map((item, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-100">{item.title}</h3>
                      <span className="font-mono-num text-xs text-orange-300">
                        {item.timeToFirstIncome}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">
                      {item.realisticStart}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">Dikkat: {item.warning}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Lane 2: Mid-Term Leap */}
            <section className="rounded-2xl border border-sky-400/25 bg-[#0E1526] p-5 sm:p-6">
              <p className="text-xs font-semibold text-sky-400">Kulvar 2 · 3–12 ay</p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-50">
                Orta Vadeli Kariyer Sıçraması
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                30 / 60 / 90 günlük aşamalı geçiş planı
              </p>
              <div className="mt-4 divide-y divide-slate-800/70">
                {activeRoadmap.midTermLeap.map((phase, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                    <p className="font-mono-num text-xs font-semibold text-sky-300">
                      {phase.phase}
                    </p>
                    <h3 className="mt-0.5 text-sm font-semibold text-slate-100">{phase.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">
                      {phase.concreteAction}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Skill Gaps + First Week Steps */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-slate-50">
                Kapatman gereken beceri boşlukları
              </h2>
              <div className="mt-4 divide-y divide-slate-800/70">
                {activeRoadmap.skillGaps.map((g, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-100">{g.skill}</span>
                      <span className="text-xs text-slate-400">{g.priority}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-300">{g.howToBuild}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-slate-50">
                İlk hafta yapılacak küçük adımlar
              </h2>
              <ol className="mt-4 space-y-3">
                {activeRoadmap.firstWeekSteps.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono-num text-xs font-semibold text-emerald-400 mt-0.5">
                      0{idx + 1}.
                    </span>
                    <div>
                      <p className="text-sm text-slate-100">{s.step}</p>
                      <p className="text-xs text-slate-400">{s.duration}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-5 border-t border-slate-800/70 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-300">
                    Doğrudan iletişim / network mesajı
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyTemplate(activeRoadmap.outreachTemplate)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs text-sky-400 hover:bg-slate-800"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                </div>
                <p className="mt-2 rounded-xl bg-[#070B14] border border-slate-800/70 p-3.5 text-sm leading-relaxed text-slate-200">
                  {activeRoadmap.outreachTemplate}
                </p>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800/80 bg-[#0E1526] px-6 py-12 text-center">
          <Briefcase className="h-8 w-8 text-slate-600" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-semibold text-slate-200">
            İlk kariyer yol haritanı oluştur
          </p>
          <p className="mt-1 max-w-md text-sm text-slate-400">
            Bir başlık seçip mevcut durumunu yaz. Sana hem hızlı nakit köprüsünü hem 30/60/90
            günlük kariyer sıçramasını çıkaralım.
          </p>
        </div>
      )}

      <LegalFooterNote />
    </div>
  );
}
