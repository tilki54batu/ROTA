/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Compass,
  Home,
  LayoutGrid,
  MessageCircle,
  User,
  Wind,
} from 'lucide-react';
import type {
  ActionStep,
  CareerRoadmap,
  CultureCard,
  CvAnalysis,
  DecisionResponse,
  DeferredImpulse,
  EconomyNewsItem,
  MoodType,
  NavSection,
  OnboardingSummary,
  PlanSubView,
  ReminderItem,
  RotaState,
  ThemeAnalysis,
  UserProfile,
} from './types/rota';
import {
  clearRotaState,
  DEMO_STATE,
  FRESH_STATE,
  loadRotaState,
  saveRotaState,
} from './lib/storage';
import { Onboarding } from './components/Onboarding';
import { HomeView } from './components/HomeView';
import { AskView } from './components/AskView';
import { PlanView } from './components/PlanView';
import { CalmView } from './components/CalmView';
import { ProfileView } from './components/ProfileView';
import { OfflineIndicator, PWAInstallButton } from './components/ui/PWAInstallButton';

const PRIMARY_NAV_ITEMS: Array<{
  id: Exclude<NavSection, 'calm'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Ana Sayfa', icon: Home },
  { id: 'ask', label: 'Bana Sor', icon: MessageCircle },
  { id: 'plan', label: 'Planım', icon: LayoutGrid },
  { id: 'profile', label: 'Profil', icon: User },
];

export default function App() {
  const [state, setState] = useState<RotaState>(() => loadRotaState());
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [planSubView, setPlanSubView] = useState<PlanSubView>('hub');
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  useEffect(() => {
    saveRotaState(state);
  }, [state]);

  const navigate = (section: NavSection) => {
    setActiveSection(section);
    if (section === 'plan') {
      setPlanSubView('hub');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPlanSubView = (subView: PlanSubView) => {
    setPlanSubView(subView);
    setActiveSection('plan');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitHomePrompt = (text: string) => {
    setPendingPrompt(text);
    setActiveSection('ask');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOnboardingComplete = (profile: UserProfile, summary: OnboardingSummary) => {
    const initialSteps: ActionStep[] = summary.thirtyDayPlan.slice(0, 3).map((w, idx) => ({
      id: `ws_onb_${idx}_${Date.now()}`,
      title: `${w.focus}: ${w.action}`,
      duration: '20–45 dk',
      cost: 'Ücretsiz / düşük maliyet',
      done: false,
    }));

    setState({
      ...FRESH_STATE,
      onboardingComplete: true,
      profile: { ...profile, isDemo: false },
      onboardingSummary: summary,
      weeklySteps: initialSteps,
      homeFocus: {
        updatedAt: new Date().toISOString(),
        dailyFocus: summary.situationSummary,
        shouldDecideNow: 'Önce bilgi topla',
        shouldDecideReason: summary.topFinancialRisk,
        riskToAvoid: `${summary.riskyDecisionToAvoid.title} — ${summary.riskyDecisionToAvoid.why}`,
        recentThemeHighlight: summary.topPressureAreas[0]
          ? `${summary.topPressureAreas[0].title}: ${summary.topPressureAreas[0].detail}`
          : 'İlk kararını sorduğunda tekrar eden temaları özetleyeceğiz.',
      },
    });
    setActiveSection('home');
  };

  const handleUseDemo = () => {
    setState({ ...DEMO_STATE });
    setActiveSection('home');
  };

  const handleResetAll = () => {
    clearRotaState();
    setState({ ...FRESH_STATE });
    setActiveSection('home');
    setPlanSubView('hub');
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const handleMoodChange = (mood: MoodType) => updateProfile({ currentMood: mood });

  const handleToggleStep = (stepId: string) => {
    setState((prev) => ({
      ...prev,
      weeklySteps: prev.weeklySteps.map((s) =>
        s.id === stepId ? { ...s, done: !s.done } : s
      ),
    }));
  };

  const handleAddWeeklyStep = (title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      weeklySteps: [
        ...prev.weeklySteps.slice(0, 5),
        {
          id: `ws_${Date.now()}`,
          title: trimmed,
          duration: '20–30 dk',
          cost: 'Ücretsiz',
          done: false,
        },
      ],
    }));
  };

  const handleDeleteWeeklyStep = (stepId: string) => {
    setState((prev) => ({
      ...prev,
      weeklySteps: prev.weeklySteps.filter((s) => s.id !== stepId),
    }));
  };

  const handleAdoptWeeklySteps = (
    steps: Array<{ title: string; duration: string; cost: string }>
  ) => {
    setState((prev) => ({
      ...prev,
      weeklySteps: steps.map((s, idx) => ({
        id: `ws_${Date.now()}_${idx}`,
        title: s.title,
        duration: s.duration,
        cost: s.cost,
        done: false,
      })),
    }));
  };

  const handleSaveDecision = (decision: DecisionResponse) => {
    setState((prev) => ({
      ...prev,
      decisions: [decision, ...prev.decisions].slice(0, 30),
    }));
  };

  const handleDeleteDecision = (id: string) => {
    setState((prev) => ({
      ...prev,
      decisions: prev.decisions.filter((d) => d.id !== id),
    }));
  };

  const handleSaveRoadmap = (roadmap: CareerRoadmap) => {
    setState((prev) => ({
      ...prev,
      careerRoadmaps: [roadmap, ...prev.careerRoadmaps].slice(0, 10),
    }));
  };

  const handleSaveCv = (analysis: CvAnalysis) => {
    setState((prev) => ({
      ...prev,
      cvAnalysis: {
        ...analysis,
        fourteenDayPlan: analysis.fourteenDayPlan.map((d) => ({ ...d, done: false })),
      },
    }));
  };

  const handleTogglePlanDay = (index: number) => {
    setState((prev) => {
      if (!prev.cvAnalysis) return prev;
      return {
        ...prev,
        cvAnalysis: {
          ...prev.cvAnalysis,
          fourteenDayPlan: prev.cvAnalysis.fourteenDayPlan.map((d, i) =>
            i === index ? { ...d, done: !d.done } : d
          ),
        },
      };
    });
  };

  const handleSaveEconomy = (
    items: EconomyNewsItem[],
    sources: Array<{ title?: string; url: string }>
  ) => {
    setState((prev) => ({
      ...prev,
      economyNews: items,
      economySources: sources,
    }));
  };

  const handleUpdateCultureCard = (cultureCard: CultureCard) => {
    setState((prev) => ({ ...prev, cultureCard }));
  };

  const handleSaveThemes = (themeAnalysis: ThemeAnalysis) => {
    setState((prev) => ({ ...prev, themeAnalysis }));
  };

  const handleDeferImpulse = (item: DeferredImpulse) => {
    setState((prev) => ({
      ...prev,
      deferredImpulses: [item, ...prev.deferredImpulses].slice(0, 20),
    }));
  };

  const handleDeleteImpulse = (id: string) => {
    setState((prev) => ({
      ...prev,
      deferredImpulses: prev.deferredImpulses.filter((i) => i.id !== id),
    }));
  };

  const handleAddReminder = (item: ReminderItem) => {
    setState((prev) => ({ ...prev, reminders: [item, ...prev.reminders] }));
  };

  const handleToggleReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, done: !r.done } : r)),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  };

  if (!state.onboardingComplete) {
    return <Onboarding onComplete={handleOnboardingComplete} onUseDemo={handleUseDemo} />;
  }

  return (
    <div className="min-h-dvh bg-[#FBF7F0] text-[#1E2430] lg:flex">
      {/* Desktop Warm Sidebar (4 primary sections + calm button) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#1E2430]/8 lg:bg-[#F4EFE6] lg:sticky lg:top-0 lg:h-dvh">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-2.5 px-6 py-6 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1E2430] text-[#FAF1B6]">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-[#1E2430]">
            ROTA
          </span>
        </button>

        <nav aria-label="Ana menü" className="flex-1 space-y-1 px-3 py-2">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(item.id)}
                className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1E2430] text-[#FBF7F0]'
                    : 'text-[#4C5564] hover:bg-[#EAE2D3] hover:text-[#1E2430]'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4">
            <button
              type="button"
              onClick={() => navigate('calm')}
              className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                activeSection === 'calm'
                  ? 'bg-[#F06A52] text-white'
                  : 'bg-[#FCE2DA] text-[#5A2018] hover:bg-[#F7D3C7]'
              }`}
            >
              <Wind className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>Kafam Doldu</span>
            </button>
          </div>
        </nav>

        <div className="space-y-3 border-t border-[#1E2430]/8 px-4 py-4 text-xs">
          <PWAInstallButton variant="sidebar" />
          <div className="px-1">
            <p className="font-semibold text-[#1E2430] truncate">
              {state.profile.name || 'Misafir'} · {state.profile.city}
            </p>
            <p className="mt-0.5 text-[#6B7380] truncate">
              {state.profile.housing}
              {state.profile.isDemo ? ' · Örnek profil' : ''}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header (52px) */}
      <header className="sticky top-0 z-30 flex h-[54px] items-center justify-between border-b border-[#1E2430]/8 bg-[#FBF7F0]/95 px-4 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1E2430] text-[#FAF1B6]">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#1E2430]">
            ROTA
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton variant="icon" />
          <button
            type="button"
            onClick={() => navigate('calm')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSection === 'calm'
                ? 'bg-[#F06A52] text-white'
                : 'bg-[#FCE2DA] text-[#5A2018]'
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            Kafam Doldu
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="mx-auto max-w-4xl px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
          {activeSection === 'home' && (
            <HomeView
              state={state}
              onNavigate={navigate}
              onOpenPlanSubView={openPlanSubView}
              onSubmitPrompt={handleSubmitHomePrompt}
              onToggleStep={handleToggleStep}
              onAddStep={handleAddWeeklyStep}
              onDeleteStep={handleDeleteWeeklyStep}
              onMoodChange={handleMoodChange}
            />
          )}

          {activeSection === 'ask' && (
            <AskView
              profile={state.profile}
              decisions={state.decisions}
              pendingPrompt={pendingPrompt}
              onConsumePendingPrompt={() => setPendingPrompt(null)}
              onSaveDecision={handleSaveDecision}
              onDeleteDecision={handleDeleteDecision}
              onAdoptWeeklySteps={handleAdoptWeeklySteps}
            />
          )}

          {activeSection === 'plan' && (
            <PlanView
              state={state}
              subView={planSubView}
              onChangeSubView={(v) => {
                setPlanSubView(v);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNavigate={navigate}
              onUpdateProfile={updateProfile}
              onSaveRoadmap={handleSaveRoadmap}
              onSaveCvAnalysis={handleSaveCv}
              onTogglePlanDay={handleTogglePlanDay}
              onSaveEconomy={handleSaveEconomy}
              onUpdateCultureCard={handleUpdateCultureCard}
            />
          )}

          {activeSection === 'calm' && (
            <CalmView
              profile={state.profile}
              deferredImpulses={state.deferredImpulses}
              onMoodChange={handleMoodChange}
              onDeferImpulse={handleDeferImpulse}
              onDeleteImpulse={handleDeleteImpulse}
            />
          )}

          {activeSection === 'profile' && (
            <ProfileView
              state={state}
              onUpdateProfile={updateProfile}
              onSaveThemes={handleSaveThemes}
              onAddReminder={handleAddReminder}
              onToggleReminder={handleToggleReminder}
              onDeleteReminder={handleDeleteReminder}
              onDeleteDecision={handleDeleteDecision}
              onNavigate={navigate}
              onResetAll={handleResetAll}
              onLoadDemo={handleUseDemo}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar — 4 Primary Tabs */}
      <nav
        aria-label="Mobil alt navigasyon"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#1E2430]/10 bg-[#FBF7F0]/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid h-[64px] grid-cols-4 items-center">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#1E2430]' : 'text-[#7A828F] hover:text-[#1E2430]'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-2xl transition-colors ${
                    active ? 'bg-[#FAF1B6]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-[19px] w-[19px] shrink-0" />
                </span>
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
