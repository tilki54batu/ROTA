import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import type {
  CareerRoadmap,
  CultureCard,
  CvAnalysis,
  EconomyNewsItem,
  NavSection,
  PlanSubView,
  RotaState,
  UserProfile,
} from '../types/rota';
import { formatTRY } from '../lib/storage';
import { rotaApi } from '../lib/api';
import { MoneyView } from './MoneyView';
import { CareerView } from './CareerView';
import { CvJobView } from './CvJobView';
import { ErrorBanner, ImageWithFallback, LegalFooterNote, LoadingPanel } from './ui/RotaPrimitives';

const ILLUS_MONEY = '/src/assets/images/rota_illus_money_1797786154256.jpg';
const ILLUS_CAREER = '/src/assets/images/rota_illus_career_1797786152563.jpg';
const ILLUS_CALM = '/src/assets/images/rota_illus_calm_1797786150915.jpg';
const ILLUS_TALK = '/src/assets/images/rota_illus_talk_1797786153148.jpg';

export function PlanView({
  state,
  subView,
  onChangeSubView,
  onNavigate,
  onUpdateProfile,
  onSaveRoadmap,
  onSaveCvAnalysis,
  onTogglePlanDay,
  onSaveEconomy,
  onUpdateCultureCard,
}: {
  state: RotaState;
  subView: PlanSubView;
  onChangeSubView: (view: PlanSubView) => void;
  onNavigate: (section: NavSection) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSaveRoadmap: (roadmap: CareerRoadmap) => void;
  onSaveCvAnalysis: (analysis: CvAnalysis) => void;
  onTogglePlanDay: (index: number) => void;
  onSaveEconomy: (items: EconomyNewsItem[], sources: Array<{ title?: string; url: string }>) => void;
  onUpdateCultureCard: (card: CultureCard) => void;
}) {
  const [cultureLoading, setCultureLoading] = useState(false);
  const [cultureError, setCultureError] = useState<string | null>(null);

  const { profile, cvAnalysis, cultureCard } = state;
  const monthlySurplus = profile.monthlyNetIncome - profile.fixedExpenses - profile.variableExpenses;
  const runway = profile.fixedExpenses > 0 ? (profile.cashSavings / profile.fixedExpenses).toFixed(1) : '0.0';

  const refreshCulture = async () => {
    setCultureLoading(true);
    setCultureError(null);
    try {
      const next = await rotaApi.cultureCard(profile);
      onUpdateCultureCard(next);
    } catch (err) {
      setCultureError(err instanceof Error ? err.message : 'Yeni öneri alınamadı.');
    } finally {
      setCultureLoading(false);
    }
  };

  if (subView !== 'hub') {
    return (
      <div className="space-y-5 pb-8">
        <button
          type="button"
          onClick={() => onChangeSubView('hub')}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#F3EDE2] px-3.5 text-sm font-semibold text-[#1E2430] transition-colors hover:bg-[#EAE1D2]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Planım’a dön
        </button>

        {subView === 'money' && (
          <MoneyView
            profile={profile}
            economyNews={state.economyNews}
            economySources={state.economySources}
            onSaveEconomy={onSaveEconomy}
            onUpdateProfile={onUpdateProfile}
            initialTab="budget"
          />
        )}

        {subView === 'economy' && (
          <MoneyView
            profile={profile}
            economyNews={state.economyNews}
            economySources={state.economySources}
            onSaveEconomy={onSaveEconomy}
            onUpdateProfile={onUpdateProfile}
            initialTab="economy"
          />
        )}

        {subView === 'career' && (
          <CareerView
            profile={profile}
            roadmaps={state.careerRoadmaps}
            onSaveRoadmap={onSaveRoadmap}
          />
        )}

        {subView === 'cv' && (
          <CvJobView
            profile={profile}
            cvAnalysis={cvAnalysis}
            onSaveCvAnalysis={onSaveCvAnalysis}
            onTogglePlanDay={onTogglePlanDay}
          />
        )}

        {subView === 'culture' && (
          <div className="space-y-5">
            <header>
              <p className="text-xs font-semibold text-[#566070]">Günün nefes molası</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#1E2430] sm:text-3xl">
                Bugüne küçük bir kültür önerisi
              </h1>
            </header>

            {cultureError && <ErrorBanner message={cultureError} onRetry={() => void refreshCulture()} />}

            {cultureLoading ? (
              <LoadingPanel title="Ruh haline göre gerçek bir öneri seçiliyor..." />
            ) : cultureCard ? (
              <article className="rounded-3xl bg-[#FAF1B6] p-6 sm:p-8 text-[#1E2430] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C4829]">
                  <span>
                    {cultureCard.type} · {cultureCard.timeRequired}
                  </span>
                  <button
                    type="button"
                    onClick={() => void refreshCulture()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/80 px-3 text-xs font-semibold text-[#1E2430] hover:bg-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Başka öner
                  </button>
                </div>

                <h2 className="font-display text-2xl font-bold leading-snug">
                  {cultureCard.title}
                </h2>
                <p className="text-sm font-medium text-[#4C4829]">
                  {cultureCard.creator}
                  {cultureCard.year ? ` · ${cultureCard.year}` : ''}
                </p>
                <p className="text-base leading-relaxed text-[#2C313C]">
                  {cultureCard.whyRecommended}
                </p>
                <div className="grid gap-4 border-t border-[#1E2430]/10 pt-4 sm:grid-cols-2 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-[#566070]">Ruh halinle bağı</p>
                    <p className="mt-1 leading-relaxed">{cultureCard.moodConnection}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#1D6B45]">Küçük deneme</p>
                    <p className="mt-1 leading-relaxed">{cultureCard.microAction}</p>
                  </div>
                </div>
              </article>
            ) : (
              <div className="rounded-3xl bg-[#F3EDE2] p-8 text-center">
                <p className="text-sm text-[#434954]">
                  Henüz öneri yok. Gerçek bir kitap, film veya podcast önerisi getirelim.
                </p>
                <button
                  type="button"
                  onClick={() => void refreshCulture()}
                  className="mt-4 min-h-[46px] rounded-xl bg-[#1E2430] px-5 text-sm font-semibold text-[#FBF7F0]"
                >
                  Öneri getir
                </button>
              </div>
            )}
            <LegalFooterNote />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#1E2430]">
          Planım
        </h1>
        <p className="mt-1.5 text-base text-[#566070]">
          İhtiyacın olduğunda aç. Hepsine birden yetişmek zorunda değilsin.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChangeSubView('money')}
          className="group flex items-center gap-4 rounded-3xl bg-[#D8ECFC] p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99]"
        >
          <ImageWithFallback
            src={ILLUS_MONEY}
            alt="Cüzdan ve kahve illüstrasyonu"
            className="h-20 w-20 shrink-0 rounded-2xl"
            fallbackBg="bg-[#D8ECFC]"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-[#1E2430]">Para ve bütçe</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#2F465E] font-mono-num">
              Artan: {formatTRY(monthlySurplus)} · {runway} ay pay
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1E2430]">
              Önce cebimizi kontrol et
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeSubView('career')}
          className="group flex items-center gap-4 rounded-3xl bg-[#D8F0E1] p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99]"
        >
          <ImageWithFallback
            src={ILLUS_CAREER}
            alt="Yol ayrımı ve sırt çantası illüstrasyonu"
            className="h-20 w-20 shrink-0 rounded-2xl"
            fallbackBg="bg-[#D8F0E1]"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-[#1E2430]">Kariyer yönü</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#274C38] line-clamp-1">
              {profile.targetRole || 'Hızlı nakit ve 3–12 aylık geçiş'}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1E2430]">
              Yol haritasına bak
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeSubView('cv')}
          className="group flex items-center gap-4 rounded-3xl bg-[#FFFFFF] p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99]"
        >
          <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#F3EDE2] text-[#1E2430]">
            <span className="font-mono-num text-xl font-bold leading-none">
              {cvAnalysis ? cvAnalysis.totalScore : 'CV'}
            </span>
            <span className="mt-1 text-[10px] text-[#566070]">
              {cvAnalysis ? '/ 100' : 'kontrol'}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-[#1E2430]">CV ve iş bulma</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#566070]">
              {cvAnalysis
                ? '14 günlük plan ve mülakat soruları hazır'
                : 'Uydurma sayı olmadan CV puanla & teklif kıyasla'}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1E2430]">
              Aç
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeSubView('culture')}
          className="group flex items-center gap-4 rounded-3xl bg-[#FAF1B6] p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99]"
        >
          <ImageWithFallback
            src={ILLUS_TALK}
            alt="Konuşma balonları ve defter illüstrasyonu"
            className="h-20 w-20 shrink-0 rounded-2xl"
            fallbackBg="bg-[#FAF1B6]"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-[#1E2430]">Kültür molası</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4C4829] line-clamp-1">
              {cultureCard ? `${cultureCard.type}: ${cultureCard.title}` : 'Kitap, film, podcast önerisi'}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1E2430]">
              Bugünün önerisi
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </button>
      </div>

      {/* Quiet Secondary Links */}
      <div className="divide-y divide-[#1E2430]/10 rounded-3xl bg-[#FFFFFF] px-5">
        <button
          type="button"
          onClick={() => onChangeSubView('economy')}
          className="flex min-h-[60px] w-full items-center justify-between gap-3 py-3.5 text-left hover:text-[#F06A52]"
        >
          <div>
            <p className="text-sm font-semibold text-[#1E2430]">Ekonomi okuyucu</p>
            <p className="text-xs text-[#566070]">Gündem haberlerini panik yaratmadan sadeleştir</p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#566070]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('calm')}
          className="flex min-h-[60px] w-full items-center justify-between gap-3 py-3.5 text-left"
        >
          <div className="flex items-center gap-3">
            <ImageWithFallback
              src={ILLUS_CALM}
              alt="Sakin nefes alan karakter illüstrasyonu"
              className="h-10 w-10 shrink-0 rounded-xl"
              fallbackBg="bg-[#FCE2DA]"
            />
            <div>
              <p className="text-sm font-semibold text-[#1E2430]">Kafam doldu</p>
              <p className="text-xs text-[#566070]">60 saniye yavaşla, ani kararları yarına bırak</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#566070]" aria-hidden="true" />
        </button>
      </div>

      <LegalFooterNote />
    </div>
  );
}
