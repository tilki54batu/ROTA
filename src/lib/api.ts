import type {
  CareerRoadmap,
  CultureCard,
  CvAnalysis,
  DecisionResponse,
  DeferredImpulse,
  EconomyCategory,
  EconomyNewsItem,
  FinanceDecisionResult,
  HomeFocus,
  JobOfferInput,
  OfferComparisonResult,
  OnboardingSummary,
  ThemeAnalysis,
  UserProfile,
} from '../types/rota';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string' && data.error.trim()
        ? data.error
        : 'Bağlantı sırasında bir hata oluştu. Lütfen tekrar dene.'
    );
  }
  return data as T;
}

export const rotaApi = {
  onboardingSummary: (profile: UserProfile) =>
    postJson<OnboardingSummary>('/api/rota/onboarding-summary', { profile }),

  decide: (question: string, profile: UserProfile, historyContext: string[]) =>
    postJson<DecisionResponse>('/api/rota/decide', { question, profile, historyContext }),

  career: (topic: string, goalDetail: string, profile: UserProfile) =>
    postJson<CareerRoadmap>('/api/rota/career', { topic, goalDetail, profile }),

  analyzeCv: (payload: {
    cvText?: string;
    fileData?: string;
    mimeType?: string;
    fileName?: string;
    targetRole: string;
    profile: UserProfile;
  }) => postJson<CvAnalysis>('/api/rota/cv-analyze', payload),

  compareOffers: (currentJob: JobOfferInput, newOffer: JobOfferInput, profile: UserProfile) =>
    postJson<OfferComparisonResult>('/api/rota/offer-compare', {
      currentJob,
      newOffer,
      profile,
    }),

  financeCheck: (payload: {
    decisionTitle: string;
    estimatedPrice: number;
    monthlyInstallment: number;
    fundingSource: string;
    profile: UserProfile;
  }) => postJson<FinanceDecisionResult>('/api/rota/finance-check', payload),

  economyNews: (category: EconomyCategory | 'Tümü', profile: UserProfile) =>
    postJson<{ items: EconomyNewsItem[]; sources: Array<{ title?: string; url: string }> }>(
      '/api/rota/economy-news',
      { category, profile }
    ),

  cultureCard: (profile: UserProfile, preferredType?: string) =>
    postJson<CultureCard>('/api/rota/culture-card', { profile, preferredType }),

  themes: (
    decisions: DecisionResponse[],
    deferredImpulses: DeferredImpulse[],
    profile: UserProfile
  ) =>
    postJson<ThemeAnalysis>('/api/rota/themes', {
      decisions: decisions.map((d) => ({
        question: d.question,
        detectedTheme: d.detectedTheme,
        riskLevel: d.riskLevel,
      })),
      deferredImpulses,
      profile,
    }),

  homeFocus: (profile: UserProfile, recentQuestions: string[]) =>
    postJson<HomeFocus>('/api/rota/home-focus', { profile, recentQuestions }),

  calmCheck: (payload: {
    emotion: string;
    whatHappened: string;
    urgentDecision: string;
    canWait24h: string;
    isSafe: string;
    profile: UserProfile;
  }) =>
    postJson<{
      isCrisis: boolean;
      groundingNote: string;
      pauseReason: string;
      safestSmallStep: string;
    }>('/api/rota/calm-check', payload),
};
