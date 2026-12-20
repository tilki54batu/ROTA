export type NavSection = 'home' | 'ask' | 'plan' | 'profile' | 'calm';

export type PlanSubView = 'hub' | 'money' | 'economy' | 'career' | 'cv' | 'culture';

export type HousingStatus =
  | 'Kira'
  | 'Aile yanında'
  | 'Yurt'
  | 'Ev arkadaşı'
  | 'Diğer';

export type MainChallenge =
  | 'Kariyer'
  | 'Para'
  | 'İşsizlik'
  | 'İlişki/evlilik'
  | 'Aile baskısı'
  | 'Eğitim'
  | 'Ruh hali'
  | 'Karar verememe'
  | 'Diğer';

export type MoodType =
  | 'Sakin'
  | 'Kaygılı'
  | 'Öfkeli'
  | 'Tükenmiş'
  | 'Umutsuz'
  | 'Kararsız'
  | 'Aşırı heyecanlı'
  | 'Uyuşmuş';

export type RiskLevel =
  | 'Düşük risk'
  | 'Kontrollü risk'
  | 'Yüksek risk'
  | 'Şu an önerilmez';

export type TimingVerdict =
  | 'Bugün harekete geç'
  | 'Önce bilgi topla'
  | '7 gün bekle ve test et'
  | 'Şimdilik bu kararı alma';

export interface UserProfile {
  name: string;
  age: number;
  city: string;
  housing: HousingStatus;
  monthlyNetIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  totalDebt: number;
  cashSavings: number;
  unemploymentRisk: 'Düşük' | 'Orta' | 'Yüksek' | 'Şu an işsiz';
  militaryStatus: 'Yapıldı' | 'Tecilli' | 'Muaf' | 'Planlanıyor' | 'Uygulanmaz';
  workStatus: 'SGK tam zamanlı' | 'Part-time / öğrenci' | 'Freelance / Bağ-Kur' | 'Kayıt dışı' | 'İş arıyor';
  familyPressure: 'Yok' | 'Hafif' | 'Belirgin' | 'Yoğun';
  relationshipGoal: 'Yok / belirsiz' | 'İlişki var' | 'Evlilik / ev kurma planı' | 'Ayrılık / kararsız';
  careerSwitchIntent: boolean;
  mainChallenge: MainChallenge;
  skills: string[];
  sixMonthGoal: string;
  currentRole: string;
  targetRole: string;
  currentMood: MoodType;
  isDemo?: boolean;
}

export interface OnboardingSummary {
  situationSummary: string;
  topPressureAreas: Array<{ title: string; detail: string }>;
  topFinancialRisk: string;
  topSkills: string[];
  thirtyDayPlan: Array<{ week: string; focus: string; action: string }>;
  riskyDecisionToAvoid: { title: string; why: string };
}

export interface ActionStep {
  id: string;
  title: string;
  duration: string;
  cost: string;
  done: boolean;
}

export interface DecisionResponse {
  id: string;
  question: string;
  createdAt: string;
  isCrisis: boolean;
  crisisGuidance?: {
    message: string;
    immediateSteps: string[];
  };
  shortDecision: string;
  realityCheck: Array<{ factor: string; assessment: string }>;
  riskLevel: RiskLevel;
  riskReason: string;
  weeklySteps: Array<{ title: string; duration: string; cost: string }>;
  timingVerdict: TimingVerdict;
  timingReason: string;
  followUpQuestion: string;
  specialistNote?: string;
  detectedTheme: string;
}

export interface CareerRoadmap {
  topic: string;
  createdAt: string;
  summary: string;
  targetPositions: string[];
  skillGaps: Array<{ skill: string; priority: string; howToBuild: string }>;
  quickCashBridge: Array<{ title: string; realisticStart: string; timeToFirstIncome: string; warning: string }>;
  midTermLeap: Array<{ phase: string; title: string; concreteAction: string }>;
  firstWeekSteps: Array<{ step: string; duration: string }>;
  outreachTemplate: string;
  realityNote: string;
}

export interface CvAnalysis {
  createdAt: string;
  targetRole: string;
  fileName?: string;
  totalScore: number;
  impactScore: number;
  roleFitScore: number;
  clarityScore: number;
  atsScore: number;
  strengths: string[];
  missingInfo: string[];
  redFlags: string[];
  fluffSentences: string[];
  vagueDescriptions: string[];
  improvements: Array<{ section: string; recommendation: string }>;
  targetKeywords: string[];
  beforeAfterExamples: Array<{ before: string; after: string; note: string }>;
  fourteenDayPlan: Array<{
    day: string;
    channel: 'Başvuru' | 'Network' | 'Doğrudan İletişim' | 'Hazırlık';
    task: string;
    done?: boolean;
  }>;
  interviewQuestions: Array<{ question: string; whatTheyCheck: string; hint: string }>;
}

export interface JobOfferInput {
  label: string;
  netSalary: number;
  monthlyTransport: number;
  monthlyFoodValue: number;
  weeklyHours: number;
  commuteMinutesPerDay: number;
  remoteDaysPerWeek: number;
  growthRating: number;
  notes: string;
}

export interface OfferComparisonResult {
  verdict: string;
  riskLevel: RiskLevel;
  currentRealHourly: number;
  offerRealHourly: number;
  monthlyNetDifference: number;
  hiddenFactors: string[];
  questionsToAskHR: string[];
}

export interface FinanceDecisionResult {
  decisionTitle: string;
  canAffordFromSurplus: boolean;
  shortVerdict: string;
  riskLevel: RiskLevel;
  emergencyBufferWarning: boolean;
  estimatedMonthlyTotalCost: number;
  hiddenCosts: Array<{ item: string; explanation: string; estimatedImpact: string }>;
  saferAlternatives: string[];
  threeStepsBeforeBuying: string[];
  specialistNote?: string;
}

export type EconomyCategory =
  | 'Faiz ve Merkez Bankası'
  | 'Enflasyon ve vergiler'
  | 'Döviz'
  | 'Altın ve emtia'
  | 'İş gücü piyasası'
  | 'Konut ve kira'
  | 'Jeopolitik gelişmeler'
  | 'Tüketici fiyatları';

export interface EconomyNewsItem {
  id: string;
  category: EconomyCategory;
  headline: string;
  date: string;
  source: string;
  sourceUrl?: string;
  shortSummary: string;
  whoItAffects: string;
  shortTermImpact: string;
  midTermImpact: string;
  expectedOrSurprise: string;
  impactOnUserLife: string;
  fomoWarning: string;
  reflectionQuestion: string;
}

export interface CultureCard {
  date: string;
  type: 'Kitap' | 'Film' | 'Dizi' | 'Belgesel' | 'Podcast' | 'Makale' | 'Müzik / Albüm' | '15 Dakikalık Egzersiz' | 'Küçük Davranış Görevi';
  title: string;
  creator: string;
  year?: string;
  whyRecommended: string;
  moodConnection: string;
  timeRequired: string;
  microAction: string;
}

export interface ThemeAnalysis {
  updatedAt: string;
  summary: string;
  themes: Array<{ theme: string; evidence: string; suggestion: string }>;
  disclaimer: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  dueDate: string;
  category: 'Kariyer' | 'Para' | 'Karar' | 'Kendime Not';
  done: boolean;
}

export interface DeferredImpulse {
  id: string;
  label: string;
  note: string;
  deferredUntil: string;
  createdAt: string;
}

export interface HomeFocus {
  updatedAt: string;
  dailyFocus: string;
  shouldDecideNow: TimingVerdict;
  shouldDecideReason: string;
  riskToAvoid: string;
  recentThemeHighlight: string;
}

export interface RotaState {
  onboardingComplete: boolean;
  profile: UserProfile;
  onboardingSummary: OnboardingSummary | null;
  weeklySteps: ActionStep[];
  decisions: DecisionResponse[];
  careerRoadmaps: CareerRoadmap[];
  cvAnalysis: CvAnalysis | null;
  economyNews: EconomyNewsItem[];
  economySources: Array<{ title?: string; url: string }>;
  cultureCard: CultureCard | null;
  themeAnalysis: ThemeAnalysis | null;
  reminders: ReminderItem[];
  deferredImpulses: DeferredImpulse[];
  homeFocus: HomeFocus | null;
}
