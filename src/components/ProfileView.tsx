import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Square,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  DecisionResponse,
  HousingStatus,
  MainChallenge,
  NavSection,
  ReminderItem,
  RotaState,
  ThemeAnalysis,
  UserProfile,
} from '../types/rota';
import { rotaApi } from '../lib/api';
import { formatTRY } from '../lib/storage';
import {
  ErrorBanner,
  LegalFooterNote,
  LoadingPanel,
} from './ui/RotaPrimitives';
import { PWAInstallButton } from './ui/PWAInstallButton';

const HOUSING_OPTS: HousingStatus[] = ['Kira', 'Aile yanında', 'Yurt', 'Ev arkadaşı', 'Diğer'];
const CHALLENGE_OPTS: MainChallenge[] = [
  'Kariyer',
  'Para',
  'İşsizlik',
  'İlişki/evlilik',
  'Aile baskısı',
  'Eğitim',
  'Ruh hali',
  'Karar verememe',
  'Diğer',
];

export function ProfileView({
  state,
  onUpdateProfile,
  onSaveThemes,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onDeleteDecision,
  onNavigate,
  onResetAll,
  onLoadDemo,
}: {
  state: RotaState;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSaveThemes: (analysis: ThemeAnalysis) => void;
  onAddReminder: (item: ReminderItem) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onDeleteDecision: (id: string) => void;
  onNavigate: (section: NavSection) => void;
  onResetAll: () => void;
  onLoadDemo: () => void;
}) {
  const [draft, setDraft] = useState<UserProfile>({ ...state.profile });
  const [skillsText, setSkillsText] = useState(state.profile.skills.join(', '));
  const [savedMsg, setSavedMsg] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [expandedDecision, setExpandedDecision] = useState<DecisionResponse | null>(null);
  const [themeLoading, setThemeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [remTitle, setRemTitle] = useState('');
  const [remDate, setRemDate] = useState(new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10));
  const [remCat, setRemCat] = useState<ReminderItem['category']>('Karar');

  useEffect(() => {
    setDraft({ ...state.profile });
    setSkillsText(state.profile.skills.join(', '));
  }, [state.profile]);

  const saveProfile = () => {
    const parsedSkills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateProfile({ ...draft, skills: parsedSkills, isDemo: false });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  const analyzeThemes = async () => {
    setError(null);
    setThemeLoading(true);
    try {
      const result = await rotaApi.themes(state.decisions, state.deferredImpulses, state.profile);
      onSaveThemes(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tema analizi yapılamadı.');
    } finally {
      setThemeLoading(false);
    }
  };

  const submitReminder = () => {
    if (!remTitle.trim()) return;
    onAddReminder({
      id: `rem_${Date.now()}`,
      title: remTitle.trim(),
      dueDate: remDate,
      category: remCat,
      done: false,
    });
    setRemTitle('');
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-400">Profilim ve Hafıza</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Gerçek koşulların güncel kalsın.
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Tüm verilerin yalnızca bu tarayıcıda (localStorage) saklanır.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0E1526] px-3.5 text-xs font-medium text-slate-200 hover:border-slate-500 whitespace-nowrap"
          >
            <UserCheck className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            Örnek profili yükle
          </button>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/20 px-3.5 text-xs font-medium text-rose-200 hover:bg-rose-950/40 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Sıfırla
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetAll();
                }}
                className="inline-flex min-h-[40px] items-center rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-500 whitespace-nowrap"
              >
                Evet, sil
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-700 bg-[#0E1526] px-3 text-xs font-medium text-slate-200 whitespace-nowrap"
              >
                Vazgeç
              </button>
            </div>
          )}
        </div>
      </header>

      <PWAInstallButton variant="card" />

      {/* Repeating Themes */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Konuşmalarında tekrar eden temalar
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Psikolojik tanı değildir; geçmiş sorularından örüntü özeti çıkarır.
            </p>
          </div>
          <button
            type="button"
            disabled={themeLoading}
            onClick={() => void analyzeThemes()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#141D33] px-3.5 text-xs font-semibold text-slate-100 hover:border-slate-500 disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${themeLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Temaları güncelle
          </button>
        </div>

        {error && (
          <div className="mt-4">
            <ErrorBanner message={error} />
          </div>
        )}
        {themeLoading && (
          <div className="mt-4">
            <LoadingPanel title="Geçmiş karar ve notlarındaki temalar inceleniyor..." />
          </div>
        )}

        {state.themeAnalysis ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-slate-200">{state.themeAnalysis.summary}</p>
            <div className="divide-y divide-slate-800/70">
              {state.themeAnalysis.themes.map((t, idx) => (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-sky-300">{t.theme}</p>
                  <p className="mt-1 text-xs text-slate-400">{t.evidence}</p>
                  <p className="mt-1 text-sm text-slate-200">{t.suggestion}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">{state.themeAnalysis.disclaimer}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-400">
            Henüz tema analizi çalıştırılmadı. “Temaları güncelle”ye basarak geçmiş sorularından
            tekrar eden örüntüleri görebilirsin ({state.decisions.length} karar ·{' '}
            {state.deferredImpulses.length} ertelenen ani karar).
          </p>
        )}
      </section>

      {/* Profile Editor */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-slate-50">
          Profil ve gerçek hayat koşulları
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-xs text-slate-400">İsim / Hitap</label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Yaş</label>
            <input
              type="number"
              min={18}
              max={35}
              value={draft.age}
              onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) || 18 })}
              className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Şehir</label>
            <input
              type="text"
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Barınma</label>
            <select
              value={draft.housing}
              onChange={(e) => setDraft({ ...draft, housing: e.target.value as HousingStatus })}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              {HOUSING_OPTS.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">En çok zorlayan konu</label>
            <select
              value={draft.mainChallenge}
              onChange={(e) =>
                setDraft({ ...draft, mainChallenge: e.target.value as MainChallenge })
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              {CHALLENGE_OPTS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">SGK / çalışma durumu</label>
            <select
              value={draft.workStatus}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  workStatus: e.target.value as UserProfile['workStatus'],
                })
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              <option>SGK tam zamanlı</option>
              <option>Part-time / öğrenci</option>
              <option>Freelance / Bağ-Kur</option>
              <option>Kayıt dışı</option>
              <option>İş arıyor</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">İşsizlik riski</label>
            <select
              value={draft.unemploymentRisk}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  unemploymentRisk: e.target.value as UserProfile['unemploymentRisk'],
                })
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              <option>Düşük</option>
              <option>Orta</option>
              <option>Yüksek</option>
              <option>Şu an işsiz</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Askerlik durumu</label>
            <select
              value={draft.militaryStatus}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  militaryStatus: e.target.value as UserProfile['militaryStatus'],
                })
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              <option>Yapıldı</option>
              <option>Tecilli</option>
              <option>Muaf</option>
              <option>Planlanıyor</option>
              <option>Uygulanmaz</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Aile baskısı</label>
            <select
              value={draft.familyPressure}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  familyPressure: e.target.value as UserProfile['familyPressure'],
                })
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              <option>Yok</option>
              <option>Hafif</option>
              <option>Belirgin</option>
              <option>Yoğun</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">İlişki / evlilik hedefi</label>
            <select
              value={draft.relationshipGoal}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  relationshipGoal: e.target.value as UserProfile['relationshipGoal'],
                })
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              <option>Yok / belirsiz</option>
              <option>İlişki var</option>
              <option>Evlilik / ev kurma planı</option>
              <option>Ayrılık / kararsız</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Aylık net gelir (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.monthlyNetIncome}
              onChange={(e) =>
                setDraft({ ...draft, monthlyNetIncome: Number(e.target.value) || 0 })
              }
              className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Zorunlu gider (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.fixedExpenses}
              onChange={(e) =>
                setDraft({ ...draft, fixedExpenses: Number(e.target.value) || 0 })
              }
              className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Değişken gider (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.variableExpenses}
              onChange={(e) =>
                setDraft({ ...draft, variableExpenses: Number(e.target.value) || 0 })
              }
              className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Nakit birikim (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.cashSavings}
              onChange={(e) =>
                setDraft({ ...draft, cashSavings: Number(e.target.value) || 0 })
              }
              className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Toplam borç (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.totalDebt}
              onChange={(e) => setDraft({ ...draft, totalDebt: Number(e.target.value) || 0 })}
              className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs text-slate-400">Beceriler (virgülle ayır)</label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Hedef rol / alan</label>
            <input
              type="text"
              value={draft.targetRole}
              onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-400">6 aylık ana hedefin</label>
          <textarea
            rows={2}
            value={draft.sixMonthGoal}
            onChange={(e) => setDraft({ ...draft, sixMonthGoal: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-700/80 bg-[#070B14] p-3 text-sm text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-400 font-mono-num">
            Özet: Gelir {formatTRY(draft.monthlyNetIncome)} · Zorunlu {formatTRY(draft.fixedExpenses)}
          </p>
          <button
            type="button"
            onClick={saveProfile}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white hover:bg-orange-400 whitespace-nowrap"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {savedMsg ? 'Kaydedildi' : 'Değişiklikleri kaydet'}
          </button>
        </div>
      </section>

      {/* Reminders */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-slate-50">Hatırlatıcılar</h2>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={remTitle}
            onChange={(e) => setRemTitle(e.target.value)}
            placeholder="Yeni hatırlatıcı..."
            className="min-h-[42px] flex-1 rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
          />
          <input
            type="date"
            value={remDate}
            onChange={(e) => setRemDate(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-xs text-slate-100"
          />
          <select
            value={remCat}
            onChange={(e) => setRemCat(e.target.value as ReminderItem['category'])}
            className="min-h-[42px] rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-xs text-slate-100"
          >
            <option>Kariyer</option>
            <option>Para</option>
            <option>Karar</option>
            <option>Kendime Not</option>
          </select>
          <button
            type="button"
            onClick={submitReminder}
            className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-slate-700 bg-[#141D33] px-4 text-xs font-semibold text-slate-100 hover:border-slate-500 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ekle
          </button>
        </div>

        <ul className="mt-4 divide-y divide-slate-800/70">
          {state.reminders.length === 0 ? (
            <li className="py-3 text-sm text-slate-500">Henüz hatırlatıcı yok.</li>
          ) : (
            state.reminders.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onToggleReminder(r.id)}
                  className="flex min-h-[40px] flex-1 items-center gap-3 text-left"
                >
                  {r.done ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm ${
                        r.done ? 'text-slate-500 line-through' : 'text-slate-200'
                      }`}
                    >
                      {r.title}
                    </p>
                    <p className="font-mono-num text-xs text-slate-500">
                      {r.category} · {r.dueDate}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label="Hatırlatıcıyı sil"
                  onClick={() => onDeleteReminder(r.id)}
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))
          )}
        </ul>
      </section>

      {/* Saved Conversation & Decision History */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Konuşma ve karar geçmişi
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {state.decisions.length} kayıt · localStorage’da saklanır
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ask')}
            className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap"
          >
            Yeni soru sor
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {state.decisions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            Henüz kaydedilmiş bir karar konuşması yok.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-800/70">
            {state.decisions.map((dec) => {
              const isOpen = expandedDecision?.id === dec.id;
              return (
                <li key={dec.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedDecision(isOpen ? null : dec)}
                      className="min-h-[40px] flex-1 text-left"
                    >
                      <p className="text-sm font-medium text-slate-100">{dec.question}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {dec.detectedTheme} · {dec.riskLevel} ·{' '}
                        {new Date(dec.createdAt).toLocaleDateString('tr-TR')}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="Kaydı sil"
                      onClick={() => {
                        onDeleteDecision(dec.id);
                        if (isOpen) setExpandedDecision(null);
                      }}
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {isOpen && (
                    <div className="mt-3 rounded-xl border border-slate-800/80 bg-[#070B14] p-3.5 text-sm space-y-2">
                      <p className="font-medium text-slate-100">{dec.shortDecision}</p>
                      <p className="text-xs text-slate-400">
                        Zamanlama: {dec.timingVerdict} — {dec.timingReason}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <LegalFooterNote />
    </div>
  );
}
