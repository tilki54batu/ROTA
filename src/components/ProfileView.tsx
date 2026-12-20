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
  const [remError, setRemError] = useState<string | null>(null);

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
    if (!remTitle.trim()) {
      setRemError('Önce kısa bir not yaz.');
      return;
    }
    setRemError(null);
    onAddReminder({
      id: `rem_${Date.now()}`,
      title: remTitle.trim(),
      dueDate: remDate,
      category: remCat,
      done: false,
    });
    setRemTitle('');
  };

  const inputClass =
    'mt-1 min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3.5 text-sm text-[#1E2430] focus:outline-none focus:ring-2 focus:ring-[#1E2430]/15';

  const completedReminders = state.reminders.filter((r) => r.done);

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1E2430]">
            Profil
          </h1>
          <p className="mt-1 text-sm text-[#566070]">
            Koşulların sadece bu tarayıcıda saklanır, istediğin zaman değiştirebilirsin.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#F3EDE2] px-3.5 text-xs font-semibold text-[#1E2430] hover:bg-[#EAE1D2] whitespace-nowrap"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#235D8F]" aria-hidden="true" />
            Örnek profili yükle
          </button>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#FCE2DA] px-3.5 text-xs font-semibold text-[#5A2018] hover:bg-[#F7D3C7] whitespace-nowrap"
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
                className="inline-flex min-h-[40px] items-center rounded-2xl bg-[#C8432B] px-3.5 text-xs font-semibold text-white whitespace-nowrap"
              >
                Evet, sil
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="inline-flex min-h-[40px] items-center rounded-2xl bg-[#F3EDE2] px-3.5 text-xs font-semibold text-[#1E2430] whitespace-nowrap"
              >
                Vazgeç
              </button>
            </div>
          )}
        </div>
      </header>

      <PWAInstallButton variant="card" />

      {/* Repeating Themes */}
      <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1E2430]">
              Tekrar eden temalar
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7380]">
              Tanı değil; sorularından görünen kısa bir örüntü özeti.
            </p>
          </div>
          <button
            type="button"
            disabled={themeLoading}
            onClick={() => void analyzeThemes()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#F3EDE2] px-3.5 text-xs font-semibold text-[#1E2430] hover:bg-[#FAF1B6] disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${themeLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Temaları güncelle
          </button>
        </div>

        {error && (
          <div className="mt-4">
            <ErrorBanner message={error} onRetry={() => void analyzeThemes()} />
          </div>
        )}
        {themeLoading && (
          <div className="mt-4">
            <LoadingPanel title="Geçmiş konuşmalardaki temalar inceleniyor..." />
          </div>
        )}

        {state.themeAnalysis ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[#3D4554]">{state.themeAnalysis.summary}</p>
            <div className="divide-y divide-[#1E2430]/8">
              {state.themeAnalysis.themes.map((t, idx) => (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-bold text-[#235D8F]">{t.theme}</p>
                  <p className="mt-1 text-xs text-[#6B7380]">{t.evidence}</p>
                  <p className="mt-1 text-sm text-[#1E2430]">{t.suggestion}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#7A828F]">{state.themeAnalysis.disclaimer}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#566070]">
            Henüz özet çıkarılmadı ({state.decisions.length} konuşma ·{' '}
            {state.deferredImpulses.length} ertelenen karar).
          </p>
        )}
      </section>

      {/* Profile Editor */}
      <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#1E2430]">
          Bilgilerin ve koşulların
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="text-xs font-medium text-[#566070]">İsim / Hitap</label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Yaş</label>
            <input
              type="number"
              min={18}
              max={35}
              value={draft.age}
              onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) || 18 })}
              className={`font-mono-num ${inputClass}`}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Şehir</label>
            <input
              type="text"
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Barınma</label>
            <select
              value={draft.housing}
              onChange={(e) => setDraft({ ...draft, housing: e.target.value as HousingStatus })}
              className={inputClass}
            >
              {HOUSING_OPTS.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">En çok zorlayan konu</label>
            <select
              value={draft.mainChallenge}
              onChange={(e) =>
                setDraft({ ...draft, mainChallenge: e.target.value as MainChallenge })
              }
              className={inputClass}
            >
              {CHALLENGE_OPTS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">SGK / çalışma durumu</label>
            <select
              value={draft.workStatus}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  workStatus: e.target.value as UserProfile['workStatus'],
                })
              }
              className={inputClass}
            >
              <option>SGK tam zamanlı</option>
              <option>Part-time / öğrenci</option>
              <option>Freelance / Bağ-Kur</option>
              <option>Kayıt dışı</option>
              <option>İş arıyor</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">İşsizlik riski</label>
            <select
              value={draft.unemploymentRisk}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  unemploymentRisk: e.target.value as UserProfile['unemploymentRisk'],
                })
              }
              className={inputClass}
            >
              <option>Düşük</option>
              <option>Orta</option>
              <option>Yüksek</option>
              <option>Şu an işsiz</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Askerlik durumu</label>
            <select
              value={draft.militaryStatus}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  militaryStatus: e.target.value as UserProfile['militaryStatus'],
                })
              }
              className={inputClass}
            >
              <option>Yapıldı</option>
              <option>Tecilli</option>
              <option>Muaf</option>
              <option>Planlanıyor</option>
              <option>Uygulanmaz</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Aile baskısı</label>
            <select
              value={draft.familyPressure}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  familyPressure: e.target.value as UserProfile['familyPressure'],
                })
              }
              className={inputClass}
            >
              <option>Yok</option>
              <option>Hafif</option>
              <option>Belirgin</option>
              <option>Yoğun</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Aylık net gelir (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.monthlyNetIncome}
              onChange={(e) =>
                setDraft({ ...draft, monthlyNetIncome: Number(e.target.value) || 0 })
              }
              className={`font-mono-num ${inputClass}`}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Zorunlu gider (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.fixedExpenses}
              onChange={(e) =>
                setDraft({ ...draft, fixedExpenses: Number(e.target.value) || 0 })
              }
              className={`font-mono-num ${inputClass}`}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Nakit birikim (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.cashSavings}
              onChange={(e) =>
                setDraft({ ...draft, cashSavings: Number(e.target.value) || 0 })
              }
              className={`font-mono-num ${inputClass}`}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Değişken gider (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.variableExpenses}
              onChange={(e) =>
                setDraft({ ...draft, variableExpenses: Number(e.target.value) || 0 })
              }
              className={`font-mono-num ${inputClass}`}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Toplam borç (TL)</label>
            <input
              type="number"
              min={0}
              value={draft.totalDebt}
              onChange={(e) => setDraft({ ...draft, totalDebt: Number(e.target.value) || 0 })}
              className={`font-mono-num ${inputClass}`}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">İlişki / evlilik</label>
            <select
              value={draft.relationshipGoal}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  relationshipGoal: e.target.value as UserProfile['relationshipGoal'],
                })
              }
              className={inputClass}
            >
              <option>Yok / belirsiz</option>
              <option>İlişki var</option>
              <option>Evlilik / ev kurma planı</option>
              <option>Ayrılık / kararsız</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-[#566070]">Beceriler (virgülle ayır)</label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#566070]">Hedef rol / alan</label>
            <input
              type="text"
              value={draft.targetRole}
              onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-[#566070]">6 aylık ana hedefin</label>
          <textarea
            rows={2}
            value={draft.sixMonthGoal}
            onChange={(e) => setDraft({ ...draft, sixMonthGoal: e.target.value })}
            className="mt-1 w-full rounded-2xl bg-[#FBF7F0] p-3.5 text-sm text-[#1E2430] focus:outline-none focus:ring-2 focus:ring-[#1E2430]/15"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono-num text-xs text-[#6B7380]">
            Özet: Gelir {formatTRY(draft.monthlyNetIncome)} · Zorunlu {formatTRY(draft.fixedExpenses)}
          </p>
          <button
            type="button"
            onClick={saveProfile}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#1E2430] px-5 text-sm font-semibold text-[#FBF7F0] hover:bg-[#313A4B] whitespace-nowrap"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {savedMsg ? 'Kaydedildi' : 'Kaydet'}
          </button>
        </div>
      </section>

      {/* Reminders */}
      <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#1E2430]">Hatırlatıcılar</h2>
          {completedReminders.length > 0 && (
            <button
              type="button"
              onClick={() => completedReminders.forEach((r) => onDeleteReminder(r.id))}
              className="text-xs font-semibold text-[#6B7380] hover:text-[#B84A2C]"
            >
              Tamamlananları temizle ({completedReminders.length})
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={remTitle}
            onChange={(e) => {
              setRemTitle(e.target.value);
              if (remError) setRemError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitReminder();
            }}
            placeholder="Kendine küçük bir not..."
            className="min-h-[42px] flex-1 rounded-2xl bg-[#FBF7F0] px-3.5 text-sm text-[#1E2430]"
          />
          <input
            type="date"
            value={remDate}
            onChange={(e) => setRemDate(e.target.value)}
            className="min-h-[42px] rounded-2xl bg-[#FBF7F0] px-3 text-xs text-[#1E2430]"
          />
          <select
            value={remCat}
            onChange={(e) => setRemCat(e.target.value as ReminderItem['category'])}
            className="min-h-[42px] rounded-2xl bg-[#FBF7F0] px-3 text-xs text-[#1E2430]"
          >
            <option>Kariyer</option>
            <option>Para</option>
            <option>Karar</option>
            <option>Kendime Not</option>
          </select>
          <button
            type="button"
            onClick={submitReminder}
            className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-2xl bg-[#1E2430] px-4 text-xs font-semibold text-[#FBF7F0] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ekle
          </button>
        </div>
        {remError && <p className="mt-2 text-xs text-[#B84A2C]">{remError}</p>}

        <ul className="mt-4 divide-y divide-[#1E2430]/8">
          {state.reminders.length === 0 ? (
            <li className="py-3 text-sm text-[#6B7380]">Henüz hatırlatıcı yok.</li>
          ) : (
            state.reminders.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onToggleReminder(r.id)}
                  className="flex min-h-[40px] flex-1 items-center gap-3 text-left"
                >
                  {r.done ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-[#1D6B45]" aria-hidden="true" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-[#9AA2AF]" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        r.done ? 'text-[#8A92A0] line-through' : 'text-[#1E2430]'
                      }`}
                    >
                      {r.title}
                    </p>
                    <p className="font-mono-num text-[11px] text-[#6B7380]">
                      {r.category} · {r.dueDate}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label="Hatırlatıcıyı sil"
                  onClick={() => onDeleteReminder(r.id)}
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-[#8A92A0] hover:bg-[#FCE2DA] hover:text-[#B84A2C]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))
          )}
        </ul>
      </section>

      {/* Saved History */}
      <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1E2430]">Konuşma geçmişi</h2>
            <p className="mt-0.5 text-xs text-[#6B7380]">
              {state.decisions.length} kayıt · Sadece bu cihazda
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ask')}
            className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#1E2430] hover:text-[#F06A52] whitespace-nowrap"
          >
            Bana Sor’a git
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {state.decisions.length === 0 ? (
          <div className="mt-4 flex flex-col items-start gap-2 rounded-2xl bg-[#F3EDE2] p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#566070]">Henüz kayıtlı konuşma yok.</p>
            <button
              type="button"
              onClick={() => onNavigate('ask')}
              className="min-h-[38px] rounded-xl bg-[#1E2430] px-4 text-xs font-semibold text-[#FBF7F0]"
            >
              İlk sorunu sor
            </button>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[#1E2430]/8">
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
                      <p className="text-sm font-semibold text-[#1E2430]">{dec.question}</p>
                      <p className="mt-0.5 text-xs text-[#6B7380]">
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
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-[#8A92A0] hover:bg-[#FCE2DA] hover:text-[#B84A2C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {isOpen && (
                    <div className="mt-3 space-y-1.5 rounded-2xl bg-[#FBF7F0] p-4 text-sm">
                      <p className="font-medium text-[#1E2430]">{dec.shortDecision}</p>
                      <p className="text-xs text-[#566070]">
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

      <LegalFooterNote compact />
    </div>
  );
}
