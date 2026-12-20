/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Compass,
  FileText,
  Home,
  MessageSquare,
  User,
  Wallet,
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
  HomeFocus,
  MoodType,
  NavSection,
  OnboardingSummary,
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
import { CareerView } from './components/CareerView';
import { CvJobView } from './components/CvJobView';
import { MoneyView } from './components/MoneyView';
import { CalmView } from './components/CalmView';
import { ProfileView } from './components/ProfileView';
import { OfflineIndicator, PWAInstallButton } from './components/ui/PWAInstallButton';

const ALL_NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  calmAccent?: boolean;
}> = [
  { id: 'home', label: 'Ana Sayfa', icon: Home },
  { id: 'ask', label: 'Bana Sor', icon: MessageSquare },
  { id: 'career', label: 'Kariyer', icon: Briefcase },
  { id: 'money', label: 'Para', icon: Wallet },
  { id: 'cv', label: 'CV ve İş', icon: FileText },
  { id: 'calm', label: 'Kafam Doldu', icon: Wind, calmAccent: true },
  { id: 'profile', label: 'Profilim', icon: User },
];

const MOBILE_BOTTOM_TABS = ALL_NAV_ITEMS.filter((item) =>
  ['home', 'ask', 'career', 'money', 'cv'].includes(item.id)
);

export default function App() {
  const [state, setState] = useState<RotaState>(() => loadRotaState());
  const [activeSection, setActiveSection] = useState<NavSection>('home');

  useEffect(() => {
    saveRotaState(state);
  }, [state]);

  const navigate = (section: NavSection) => {
    setActiveSection(section);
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

  const handleUpdateHomeFocus = (homeFocus: HomeFocus) => {
    setState((prev) => ({ ...prev, homeFocus }));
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
    <div className="min-h-dvh bg-transparent text-slate-100 lg:flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-indigo-200/10 lg:bg-[#080D1D]/90 lg:backdrop-blur-md lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center gap-2.5 px-6 py-6">
          <Compass className="h-6 w-6 text-orange-500 shrink-0" aria-hidden="true" />
          <span className="font-display text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap">
            ROTA
          </span>
        </div>

        <nav aria-label="Ana menü" className="flex-1 space-y-1 px-3 py-2">
          {ALL_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? item.calmAccent
                      ? 'bg-violet-500/20 text-violet-100'
                      : 'bg-gradient-to-r from-orange-500/20 to-violet-500/15 text-slate-50'
                    : item.calmAccent
                      ? 'text-violet-300/85 hover:bg-violet-500/10 hover:text-violet-100'
                      : 'text-slate-400 hover:bg-indigo-300/5 hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active
                      ? item.calmAccent
                        ? 'text-violet-300'
                        : 'text-orange-400'
                      : ''
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-indigo-200/10 px-4 py-4 text-xs">
          <PWAInstallButton variant="sidebar" />
          <div className="px-1">
            <p className="font-medium text-slate-200 truncate">
              {state.profile.name || 'Kullanıcı'} · {state.profile.city}
            </p>
            <p className="mt-0.5 text-slate-400 truncate">
              {state.profile.housing}
              {state.profile.isDemo ? ' · Örnek profil' : ''}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header (52px) */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-indigo-200/10 bg-[#060914]/90 px-4 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Compass className="h-5 w-5 text-orange-500" aria-hidden="true" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-50">
            ROTA
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <PWAInstallButton variant="icon" />
          <button
            type="button"
            onClick={() => navigate('calm')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeSection === 'calm'
                ? 'bg-violet-500 text-white'
                : 'bg-violet-500/20 text-violet-200 hover:bg-violet-500/30'
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            Kafam Doldu
          </button>
          <button
            type="button"
            aria-label="Profilim"
            onClick={() => navigate('profile')}
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors ${
              activeSection === 'profile'
                ? 'bg-violet-500/20 text-orange-400'
                : 'text-slate-300 hover:bg-indigo-300/10'
            }`}
          >
            <User className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="mx-auto max-w-5xl px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10">
          {activeSection === 'home' && (
            <HomeView
              state={state}
              onNavigate={navigate}
              onToggleStep={handleToggleStep}
              onAddStep={handleAddWeeklyStep}
              onMoodChange={handleMoodChange}
              onUpdateHomeFocus={handleUpdateHomeFocus}
              onUpdateCultureCard={handleUpdateCultureCard}
            />
          )}

          {activeSection === 'ask' && (
            <AskView
              profile={state.profile}
              decisions={state.decisions}
              onSaveDecision={handleSaveDecision}
              onDeleteDecision={handleDeleteDecision}
              onAdoptWeeklySteps={handleAdoptWeeklySteps}
            />
          )}

          {activeSection === 'career' && (
            <CareerView
              profile={state.profile}
              roadmaps={state.careerRoadmaps}
              onSaveRoadmap={handleSaveRoadmap}
            />
          )}

          {activeSection === 'money' && (
            <MoneyView
              profile={state.profile}
              economyNews={state.economyNews}
              economySources={state.economySources}
              onSaveEconomy={handleSaveEconomy}
              onUpdateProfile={updateProfile}
            />
          )}

          {activeSection === 'cv' && (
            <CvJobView
              profile={state.profile}
              cvAnalysis={state.cvAnalysis}
              onSaveCvAnalysis={handleSaveCv}
              onTogglePlanDay={handleTogglePlanDay}
            />
          )}

          {activeSection === 'calm' && (
            <CalmView
              profile={state.profile}
              deferredImpulses={state.deferredImpulses}
              onMoodChange={handleMoodChange}
              onDeferImpulse={handleDeferImpulse}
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

      {/* Mobile Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Mobil alt navigasyon"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-indigo-200/10 bg-[#060914]/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid h-[64px] grid-cols-5 items-center">
          {MOBILE_BOTTOM_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-orange-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-[21px] w-[21px] shrink-0" />
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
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
