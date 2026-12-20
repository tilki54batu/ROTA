import React, { useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Newspaper,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import type {
  EconomyCategory,
  EconomyNewsItem,
  FinanceDecisionResult,
  UserProfile,
} from '../types/rota';
import { rotaApi } from '../lib/api';
import { formatTRY } from '../lib/storage';
import {
  ErrorBanner,
  LegalFooterNote,
  LoadingPanel,
  RiskIndicator,
} from './ui/RotaPrimitives';

type MoneyTab = 'budget' | 'economy';

const ECONOMY_CATEGORIES: Array<EconomyCategory | 'Tümü'> = [
  'Tümü',
  'Faiz ve Merkez Bankası',
  'Enflasyon ve vergiler',
  'Döviz',
  'Altın ve emtia',
  'İş gücü piyasası',
  'Konut ve kira',
  'Jeopolitik gelişmeler',
  'Tüketici fiyatları',
];

const QUICK_DECISIONS = [
  'Borçla ikinci el araba almak',
  'Evlilik ve ev kurma bütçesi',
  'Tek başına ayrı eve taşınmak',
  'Şahıs şirketi / freelance iş açmak',
  'Pahalı bir eğitim / bootcamp almak',
];

export function MoneyView({
  profile,
  economyNews,
  economySources,
  onSaveEconomy,
  onUpdateProfile,
}: {
  profile: UserProfile;
  economyNews: EconomyNewsItem[];
  economySources: Array<{ title?: string; url: string }>;
  onSaveEconomy: (items: EconomyNewsItem[], sources: Array<{ title?: string; url: string }>) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
}) {
  const [tab, setTab] = useState<MoneyTab>('budget');

  // Big decision checker state
  const [decisionTitle, setDecisionTitle] = useState(QUICK_DECISIONS[0]);
  const [estimatedPrice, setEstimatedPrice] = useState(450000);
  const [monthlyInstallment, setMonthlyInstallment] = useState(14000);
  const [fundingSource, setFundingSource] = useState('İhtiyaç kredisi + birikim');
  const [checkResult, setCheckResult] = useState<FinanceDecisionResult | null>(null);
  const [checkLoading, setCheckLoading] = useState(false);

  // Economy news state
  const [category, setCategory] = useState<EconomyCategory | 'Tümü'>('Tümü');
  const [newsLoading, setNewsLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const monthlySurplus =
    profile.monthlyNetIncome - profile.fixedExpenses - profile.variableExpenses;
  const threeMonthTarget = profile.fixedExpenses * 3;
  const runwayMonths =
    profile.fixedExpenses > 0 ? profile.cashSavings / profile.fixedExpenses : 0;
  const bufferUnder3Months = profile.fixedExpenses > 0 && profile.cashSavings < threeMonthTarget;

  const runDecisionCheck = async () => {
    setError(null);
    if (!decisionTitle.trim()) {
      setError('Değerlendirmek istediğin kararı yaz.');
      return;
    }
    setCheckLoading(true);
    try {
      const result = await rotaApi.financeCheck({
        decisionTitle: decisionTitle.trim(),
        estimatedPrice,
        monthlyInstallment,
        fundingSource,
        profile,
      });
      setCheckResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Finansal kontrol yapılamadı.');
    } finally {
      setCheckLoading(false);
    }
  };

  const fetchEconomyNews = async (selectedCat: EconomyCategory | 'Tümü') => {
    setError(null);
    setNewsLoading(true);
    try {
      const res = await rotaApi.economyNews(selectedCat, profile);
      onSaveEconomy(res.items, res.sources);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ekonomi özeti alınamadı.');
    } finally {
      setNewsLoading(false);
    }
  };

  const filteredNews =
    category === 'Tümü'
      ? economyNews
      : economyNews.filter((item) => item.category === category);

  return (
    <div className="space-y-6 pb-8">
      <header>
        <p className="text-xs font-medium text-emerald-400">Para ve Ekonomi</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          Satın alma fiyatına değil, gizli maliyete bak.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          Kişisel finans eğitim ve karar destek aracı. Kesin yatırım tavsiyesi veya getiri
          garantisi vermez; bütçeni ve risk eşiğini netleştirir.
        </p>
      </header>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-slate-800/80 bg-[#0E1526] p-1">
        <button
          type="button"
          onClick={() => setTab('budget')}
          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold sm:text-sm whitespace-nowrap ${
            tab === 'budget' ? 'bg-[#18233C] text-slate-50' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Wallet className="h-4 w-4" aria-hidden="true" />
          Bütçe ve Karar
        </button>
        <button
          type="button"
          onClick={() => setTab('economy')}
          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold sm:text-sm whitespace-nowrap ${
            tab === 'economy' ? 'bg-[#18233C] text-slate-50' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Newspaper className="h-4 w-4" aria-hidden="true" />
          Ekonomi Okuyucu
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      {tab === 'budget' && (
        <div className="space-y-6">
          {/* 3-month Emergency Warning */}
          {bufferUnder3Months && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-rose-500/35 bg-rose-950/25 p-4 text-sm text-rose-100"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
              <div>
                <p className="font-semibold text-rose-200">
                  Kırmızı uyarı: Nakit tamponun 3 aylık zorunlu giderin altında
                </p>
                <p className="mt-1 text-xs leading-relaxed text-rose-200/90">
                  3 aylık güvenli tampon hedefin{' '}
                  <span className="font-mono-num font-semibold">{formatTRY(threeMonthTarget)}</span>
                  . Şu anki birikimin{' '}
                  <span className="font-mono-num font-semibold">
                    {formatTRY(profile.cashSavings)} ({runwayMonths.toFixed(1)} ay)
                  </span>
                  . Bu seviyede yüksek borç veya yüksek oynaklık içeren kararlar ciddi risk taşır.
                </p>
              </div>
            </div>
          )}

          {/* Budget Summary + Quick Edit */}
          <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-4 border-b border-slate-800/70 pb-5">
              <div>
                <p className="text-xs text-slate-400">Aylık net fazla</p>
                <p
                  className={`font-mono-num mt-1 text-xl font-semibold ${
                    monthlySurplus >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatTRY(monthlySurplus)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Acil durum fonu</p>
                <p
                  className={`font-mono-num mt-1 text-xl font-semibold ${
                    bufferUnder3Months ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {runwayMonths.toFixed(1)} ay
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Toplam borç</p>
                <p className="font-mono-num mt-1 text-xl font-semibold text-slate-100">
                  {formatTRY(profile.totalDebt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">3 aylık hedef</p>
                <p className="font-mono-num mt-1 text-xl font-semibold text-sky-300">
                  {formatTRY(threeMonthTarget)}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: 'Net gelir', key: 'monthlyNetIncome' as const, val: profile.monthlyNetIncome },
                { label: 'Zorunlu gider', key: 'fixedExpenses' as const, val: profile.fixedExpenses },
                { label: 'Değişken gider', key: 'variableExpenses' as const, val: profile.variableExpenses },
                { label: 'Nakit birikim', key: 'cashSavings' as const, val: profile.cashSavings },
                { label: 'Toplam borç', key: 'totalDebt' as const, val: profile.totalDebt },
              ].map((field) => (
                <div key={field.key}>
                  <label className="text-xs text-slate-400">{field.label} (TL)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={field.val}
                    onChange={(e) =>
                      onUpdateProfile({ [field.key]: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Big Decision Check */}
          <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-slate-50">
              “Bu kararı finanse edecek aylık net fazlan var mı?”
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Araç, evlilik, taşınma, şirket açma veya pahalı eğitim öncesi gizli maliyetleri hesapla.
            </p>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
              {QUICK_DECISIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setDecisionTitle(q)}
                  className={`min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    decisionTitle === q
                      ? 'border-orange-500/60 bg-orange-500/15 text-orange-200'
                      : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <label className="text-xs text-slate-400">Karar</label>
                <input
                  type="text"
                  value={decisionTitle}
                  onChange={(e) => setDecisionTitle(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Tahmini toplam tutar (TL)</label>
                <input
                  type="number"
                  min={0}
                  value={estimatedPrice}
                  onChange={(e) => setEstimatedPrice(Number(e.target.value) || 0)}
                  className="font-mono-num mt-1 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Aylık taksit / yük (TL)</label>
                <input
                  type="number"
                  min={0}
                  value={monthlyInstallment}
                  onChange={(e) => setMonthlyInstallment(Number(e.target.value) || 0)}
                  className="font-mono-num mt-1 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1 max-w-md">
                <label className="text-xs text-slate-400">Finansman kaynağı</label>
                <input
                  type="text"
                  value={fundingSource}
                  onChange={(e) => setFundingSource(e.target.value)}
                  placeholder="Örn: Birikim, kredi, aile desteği"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                />
              </div>
              <button
                type="button"
                disabled={checkLoading}
                onClick={() => void runDecisionCheck()}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 whitespace-nowrap"
              >
                Gizli maliyetleri kontrol et
              </button>
            </div>
          </section>

          {checkLoading && (
            <LoadingPanel
              title="Aylık net fazlan ve gizli maliyetler hesaplanıyor..."
              subtitle="Vergi, sigorta, bakım, depozito, kredi ve iş kaybı riskleri kontrol ediliyor."
            />
          )}

          {checkResult && (
            <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-slate-50">
                  {checkResult.decisionTitle}
                </h3>
                <RiskIndicator level={checkResult.riskLevel} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 border-y border-slate-800/70 py-4">
                <div>
                  <p className="text-xs text-slate-400">Aylık net fazla yeterli mi?</p>
                  <p
                    className={`mt-1 text-base font-semibold ${
                      checkResult.canAffordFromSurplus ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {checkResult.canAffordFromSurplus ? 'Evet, mevcut fazla karşılıyor' : 'Hayır, bütçeyi aşıyor'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Gizli giderler dahil aylık tahmini yük</p>
                  <p className="font-mono-num mt-1 text-xl font-semibold text-orange-300">
                    {formatTRY(checkResult.estimatedMonthlyTotalCost)}
                  </p>
                </div>
              </div>

              <p className="text-base font-medium leading-relaxed text-slate-100">
                {checkResult.shortVerdict}
              </p>

              <div>
                <h4 className="text-xs font-semibold text-sky-400">Gizli maliyet kalemleri</h4>
                <div className="mt-2.5 divide-y divide-slate-800/70">
                  {checkResult.hiddenCosts.map((c, idx) => (
                    <div key={idx} className="grid gap-1 py-2.5 sm:grid-cols-12 sm:gap-3">
                      <span className="text-sm font-semibold text-slate-100 sm:col-span-3">
                        {c.item}
                      </span>
                      <span className="text-sm text-slate-300 sm:col-span-6">{c.explanation}</span>
                      <span className="font-mono-num text-xs text-orange-300 sm:col-span-3 sm:text-right">
                        {c.estimatedImpact}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 border-t border-slate-800/70 pt-4">
                <div>
                  <h4 className="text-xs font-semibold text-emerald-400">Daha güvenli alternatifler</h4>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
                    {checkResult.saferAlternatives.map((alt, i) => (
                      <li key={i}>· {alt}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-300">Adım atmadan önce 3 kontrol</h4>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
                    {checkResult.threeStepsBeforeBuying.map((step, i) => (
                      <li key={i}>· {step}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {tab === 'economy' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-50">
                  Sadeleştirilmiş gündem ve ekonomi okuyucu
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Haberler yatırım emrine çevrilmez; hayatına ve hedeflerine etkisi özetlenir.
                </p>
              </div>
              <button
                type="button"
                disabled={newsLoading}
                onClick={() => void fetchEconomyNews(category)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${newsLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                Güncel haberleri getir
              </button>
            </div>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
              {ECONOMY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    category === cat
                      ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {newsLoading && (
            <LoadingPanel
              title="Güncel Türkiye ekonomi gelişmeleri taranıyor..."
              subtitle="Haberler sadeleştiriliyor, FOMO uyarıları ve kişisel etkiler hazırlanıyor."
            />
          )}

          {filteredNews.length === 0 ? (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-8 text-center">
              <p className="text-sm text-slate-300">
                Bu kategoride henüz yüklü özet yok. Güncel gelişmeleri görmek için yukarıdaki
                “Güncel haberleri getir” butonuna dokun.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {item.category} · {item.date} · {item.source}
                    </span>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                      >
                        Kaynak
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-50">{item.headline}</h3>
                  <p className="text-sm leading-relaxed text-slate-200">{item.shortSummary}</p>

                  <div className="grid gap-3 border-t border-slate-800/70 pt-4 text-xs sm:grid-cols-2">
                    <div>
                      <span className="text-slate-400">Kimleri etkileyebilir: </span>
                      <span className="text-slate-200">{item.whoItAffects}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Beklenti / Sürpriz: </span>
                      <span className="text-slate-200">{item.expectedOrSurprise}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Kısa vadeli etki: </span>
                      <span className="text-slate-200">{item.shortTermImpact}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Orta vadeli etki: </span>
                      <span className="text-slate-200">{item.midTermImpact}</span>
                    </div>
                  </div>

                  <div className="border-t border-slate-800/70 pt-4 space-y-2 text-sm">
                    <p className="text-slate-200">
                      <span className="text-xs font-semibold text-sky-400 mr-1.5">
                        Senin hayatına etkisi:
                      </span>
                      {item.impactOnUserLife}
                    </p>
                    <p className="text-orange-200/90 text-xs">
                      <span className="font-semibold text-orange-400 mr-1">FOMO uyarısı:</span>
                      {item.fomoWarning}
                    </p>
                    <p className="pt-1 text-xs font-medium text-violet-200">
                      {item.reflectionQuestion ||
                        'Bu gelişme senin 1 ay, 6 ay veya 3 yıl içindeki hedefini gerçekten değiştiriyor mu?'}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}

          {economySources.length > 0 && (
            <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-4">
              <p className="text-xs font-medium text-slate-400">Doğrulanan arama kaynakları</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                {economySources.map((src, i) => (
                  <a
                    key={i}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
                  >
                    <span className="max-w-[240px] truncate">{src.title || src.url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <LegalFooterNote />
    </div>
  );
}
