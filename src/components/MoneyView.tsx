import React, { useEffect, useState } from 'react';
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
  ImageWithFallback,
  LegalFooterNote,
  LoadingPanel,
  RiskIndicator,
} from './ui/RotaPrimitives';

const ILLUS_MONEY = '/src/assets/images/rota_illus_money_1797786154256.jpg';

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
  initialTab = 'budget',
}: {
  profile: UserProfile;
  economyNews: EconomyNewsItem[];
  economySources: Array<{ title?: string; url: string }>;
  onSaveEconomy: (items: EconomyNewsItem[], sources: Array<{ title?: string; url: string }>) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  initialTab?: MoneyTab;
}) {
  const [tab, setTab] = useState<MoneyTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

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
  const [errorContext, setErrorContext] = useState<'budget' | 'economy' | null>(null);

  const monthlySurplus =
    profile.monthlyNetIncome - profile.fixedExpenses - profile.variableExpenses;
  const threeMonthTarget = profile.fixedExpenses * 3;
  const runwayMonths =
    profile.fixedExpenses > 0 ? profile.cashSavings / profile.fixedExpenses : 0;
  const bufferUnder3Months = profile.fixedExpenses > 0 && profile.cashSavings < threeMonthTarget;

  const runDecisionCheck = async () => {
    setError(null);
    setErrorContext(null);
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
      setErrorContext('budget');
    } finally {
      setCheckLoading(false);
    }
  };

  const fetchEconomyNews = async (selectedCat: EconomyCategory | 'Tümü') => {
    setError(null);
    setErrorContext(null);
    setNewsLoading(true);
    try {
      const res = await rotaApi.economyNews(selectedCat, profile);
      onSaveEconomy(res.items, res.sources);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Canlı ekonomi özeti şu an alınamadı. Biraz sonra tekrar deneyebilirsin.'
      );
      setErrorContext('economy');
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
      <header className="flex items-center gap-4">
        <ImageWithFallback
          src={ILLUS_MONEY}
          alt="Cüzdan ve kahve illüstrasyonu"
          className="h-16 w-16 shrink-0 rounded-2xl sm:h-[72px] sm:w-[72px]"
          fallbackBg="bg-[#D8ECFC]"
        />
        <div>
          <p className="text-xs font-semibold text-[#235D8F]">Para ve Ekonomi</p>
          <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-[#1E2430] sm:text-3xl">
            Önce cebimizi kontrol edelim.
          </h1>
          <p className="mt-1 text-sm text-[#566070]">
            Yatırım tavsiyesi değil; gizli maliyetleri ve bütçe riskini sakin kafayla görme alanı.
          </p>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex gap-1.5 rounded-2xl bg-[#F3EDE2] p-1.5">
        <button
          type="button"
          onClick={() => {
            setTab('budget');
            setError(null);
          }}
          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-colors sm:text-sm whitespace-nowrap ${
            tab === 'budget'
              ? 'bg-[#FFFFFF] text-[#1E2430] shadow-xs'
              : 'text-[#566070] hover:text-[#1E2430]'
          }`}
        >
          <Wallet className="h-4 w-4" aria-hidden="true" />
          Bütçe ve Karar
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('economy');
            setError(null);
          }}
          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-colors sm:text-sm whitespace-nowrap ${
            tab === 'economy'
              ? 'bg-[#FFFFFF] text-[#1E2430] shadow-xs'
              : 'text-[#566070] hover:text-[#1E2430]'
          }`}
        >
          <Newspaper className="h-4 w-4" aria-hidden="true" />
          Ekonomi Okuyucu
        </button>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={
            errorContext === 'budget'
              ? () => void runDecisionCheck()
              : errorContext === 'economy'
                ? () => void fetchEconomyNews(category)
                : undefined
          }
        />
      )}

      {tab === 'budget' && (
        <div className="space-y-6">
          {/* 3-month Emergency Warning */}
          {bufferUnder3Months && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-3xl bg-[#FCE2DA] p-4 sm:p-5 text-sm text-[#4D1D16]"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#C8432B]" aria-hidden="true" />
              <div>
                <p className="font-bold text-[#1E2430]">
                  Dikkat: Nakit tamponun 3 aylık zorunlu giderin altında
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  3 aylık güvenli tampon hedefin{' '}
                  <span className="font-mono-num font-bold">{formatTRY(threeMonthTarget)}</span>.
                  Şu anki birikimin{' '}
                  <span className="font-mono-num font-bold">
                    {formatTRY(profile.cashSavings)} ({runwayMonths.toFixed(1)} ay)
                  </span>
                  . Bu seviyede yeni borç veya ani harcama seni çok zorlayabilir.
                </p>
              </div>
            </div>
          )}

          {/* Budget Summary + Quick Edit */}
          <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-4 border-b border-[#1E2430]/8 pb-5 sm:grid-cols-4">
              <div>
                <p className="text-xs text-[#6B7380]">Aylık net fazla</p>
                <p
                  className={`font-mono-num mt-1 text-xl font-bold ${
                    monthlySurplus >= 0 ? 'text-[#1D6B45]' : 'text-[#A62E2E]'
                  }`}
                >
                  {formatTRY(monthlySurplus)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7380]">Acil durum payı</p>
                <p
                  className={`font-mono-num mt-1 text-xl font-bold ${
                    bufferUnder3Months ? 'text-[#B84A2C]' : 'text-[#1D6B45]'
                  }`}
                >
                  {runwayMonths.toFixed(1)} ay
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7380]">Toplam borç</p>
                <p className="font-mono-num mt-1 text-xl font-bold text-[#1E2430]">
                  {formatTRY(profile.totalDebt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7380]">3 aylık hedef</p>
                <p className="font-mono-num mt-1 text-xl font-bold text-[#235D8F]">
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
                  <label className="text-xs font-medium text-[#566070]">{field.label} (TL)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={field.val}
                    onChange={(e) =>
                      onUpdateProfile({ [field.key]: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="font-mono-num mt-1 min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3 text-sm font-medium text-[#1E2430] focus:outline-none focus:ring-2 focus:ring-[#235D8F]/25"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Big Decision Check */}
          <section className="rounded-3xl bg-[#D8ECFC]/55 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1E2430]">
                Bu karar bütçeni zorlar mı?
              </h2>
              <p className="mt-0.5 text-xs text-[#2C4B68]">
                Satın alma fiyatına değil, sigorta, vergi, bakım ve kredi gibi gizli yüküne bakalım.
              </p>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
              {QUICK_DECISIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setDecisionTitle(q)}
                  className={`min-h-[38px] shrink-0 rounded-2xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    decisionTitle === q
                      ? 'bg-[#1E2430] text-[#FBF7F0]'
                      : 'bg-white/80 text-[#2C4B68] hover:bg-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <label className="text-xs font-medium text-[#2C4B68]">Karar</label>
                <input
                  type="text"
                  value={decisionTitle}
                  onChange={(e) => setDecisionTitle(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-2xl bg-white px-3.5 text-sm text-[#1E2430] focus:outline-none focus:ring-2 focus:ring-[#235D8F]/25"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#2C4B68]">Tahmini toplam (TL)</label>
                <input
                  type="number"
                  min={0}
                  value={estimatedPrice}
                  onChange={(e) => setEstimatedPrice(Number(e.target.value) || 0)}
                  className="font-mono-num mt-1 min-h-[44px] w-full rounded-2xl bg-white px-3.5 text-sm text-[#1E2430] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#2C4B68]">Aylık taksit (TL)</label>
                <input
                  type="number"
                  min={0}
                  value={monthlyInstallment}
                  onChange={(e) => setMonthlyInstallment(Number(e.target.value) || 0)}
                  className="font-mono-num mt-1 min-h-[44px] w-full rounded-2xl bg-white px-3.5 text-sm text-[#1E2430] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-md flex-1">
                <label className="text-xs font-medium text-[#2C4B68]">Nasıl karşılanacak?</label>
                <input
                  type="text"
                  value={fundingSource}
                  onChange={(e) => setFundingSource(e.target.value)}
                  placeholder="Örn: Birikim, kredi, aile desteği"
                  className="mt-1 min-h-[44px] w-full rounded-2xl bg-white px-3.5 text-sm text-[#1E2430] focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={checkLoading}
                onClick={() => void runDecisionCheck()}
                className="inline-flex min-h-[46px] items-center justify-center rounded-2xl bg-[#1E2430] px-6 text-sm font-semibold text-[#FBF7F0] hover:bg-[#313A4B] disabled:opacity-50 whitespace-nowrap"
              >
                Gizli maliyetleri gör
              </button>
            </div>
          </section>

          {checkLoading && (
            <LoadingPanel
              title="Aylık net fazlan ve gizli maliyetler hesaplanıyor..."
              subtitle="Vergi, sigorta, bakım, depozito ve kredi riskleri kontrol ediliyor."
            />
          )}

          {checkResult && (
            <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[#1E2430]">
                  {checkResult.decisionTitle}
                </h3>
                <RiskIndicator level={checkResult.riskLevel} />
              </div>

              <div className="grid gap-4 border-y border-[#1E2430]/8 py-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#6B7380]">Aylık net fazla yeterli mi?</p>
                  <p
                    className={`mt-1 text-base font-bold ${
                      checkResult.canAffordFromSurplus ? 'text-[#1D6B45]' : 'text-[#A62E2E]'
                    }`}
                  >
                    {checkResult.canAffordFromSurplus
                      ? 'Evet, mevcut fazla karşılıyor'
                      : 'Hayır, bütçeyi aşıyor'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7380]">Gizli giderler dahil aylık tahmini yük</p>
                  <p className="font-mono-num mt-1 text-xl font-bold text-[#B84A2C]">
                    {formatTRY(checkResult.estimatedMonthlyTotalCost)}
                  </p>
                </div>
              </div>

              <p className="text-base font-medium leading-relaxed text-[#1E2430]">
                {checkResult.shortVerdict}
              </p>

              <div>
                <h4 className="text-xs font-bold text-[#235D8F]">Gizli maliyet kalemleri</h4>
                <div className="mt-2.5 divide-y divide-[#1E2430]/8">
                  {checkResult.hiddenCosts.map((c, idx) => (
                    <div key={idx} className="grid gap-1 py-2.5 sm:grid-cols-12 sm:gap-3">
                      <span className="text-sm font-bold text-[#1E2430] sm:col-span-3">
                        {c.item}
                      </span>
                      <span className="text-sm text-[#434954] sm:col-span-6">{c.explanation}</span>
                      <span className="font-mono-num text-xs font-semibold text-[#B84A2C] sm:col-span-3 sm:text-right">
                        {c.estimatedImpact}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 border-t border-[#1E2430]/8 pt-4 sm:grid-cols-2">
                <div>
                  <h4 className="text-xs font-bold text-[#1D6B45]">Daha güvenli alternatifler</h4>
                  <ul className="mt-2 space-y-1.5 text-sm text-[#434954]">
                    {checkResult.saferAlternatives.map((alt, i) => (
                      <li key={i}>· {alt}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#566070]">Adım atmadan önce 3 kontrol</h4>
                  <ul className="mt-2 space-y-1.5 text-sm text-[#434954]">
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
          <section className="rounded-3xl bg-[#FFFFFF] p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#1E2430]">
                  Sadeleştirilmiş gündem ve ekonomi okuyucu
                </h2>
                <p className="mt-0.5 text-xs text-[#6B7380]">
                  Haberleri panik yaratmadan ve yatırım tavsiyesi vermeden hayatına göre özetler.
                </p>
              </div>
              <button
                type="button"
                disabled={newsLoading}
                onClick={() => void fetchEconomyNews(category)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-5 text-sm font-semibold text-[#FBF7F0] hover:bg-[#313A4B] disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-4 w-4 ${newsLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Güncel haberleri getir
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
              {ECONOMY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[38px] shrink-0 rounded-2xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    category === cat
                      ? 'bg-[#D8ECFC] text-[#1E2430]'
                      : 'bg-[#F3EDE2] text-[#566070] hover:text-[#1E2430]'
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
              subtitle="Haberler sadeleştiriliyor ve senin koşullarına etkisi hazırlanıyor."
            />
          )}

          {filteredNews.length === 0 ? (
            <div className="rounded-3xl bg-[#F3EDE2] p-8 text-center space-y-4">
              <p className="mx-auto max-w-md text-sm leading-relaxed text-[#4C5564]">
                “{category}” başlığında henüz yüklü özet yok. Canlı arama servisi aktifse güncel
                gelişmeleri şimdi getirebiliriz.
              </p>
              <button
                type="button"
                disabled={newsLoading}
                onClick={() => void fetchEconomyNews(category)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-5 text-sm font-semibold text-[#FBF7F0] disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {category === 'Tümü' ? 'Tüm gündemi getir' : `${category} özetini getir`}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7380]">
                    <span>
                      {item.category} · {item.date} · {item.source}
                    </span>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#235D8F] hover:underline"
                      >
                        Kaynak
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-bold text-[#1E2430]">{item.headline}</h3>
                  <p className="text-sm leading-relaxed text-[#3D4554]">{item.shortSummary}</p>

                  <div className="grid gap-3 border-t border-[#1E2430]/8 pt-4 text-xs sm:grid-cols-2">
                    <div>
                      <span className="font-semibold text-[#6B7380]">Kimleri etkileyebilir: </span>
                      <span className="text-[#1E2430]">{item.whoItAffects}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#6B7380]">Beklenti / Sürpriz: </span>
                      <span className="text-[#1E2430]">{item.expectedOrSurprise}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#6B7380]">Kısa vadeli etki: </span>
                      <span className="text-[#1E2430]">{item.shortTermImpact}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#6B7380]">Orta vadeli etki: </span>
                      <span className="text-[#1E2430]">{item.midTermImpact}</span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#1E2430]/8 pt-4 text-sm">
                    <p className="text-[#1E2430]">
                      <span className="mr-1.5 text-xs font-bold text-[#235D8F]">
                        Senin hayatına etkisi:
                      </span>
                      {item.impactOnUserLife}
                    </p>
                    <p className="rounded-2xl bg-[#FCE2DA]/60 px-3.5 py-2 text-xs text-[#5A2018]">
                      <span className="mr-1 font-bold">FOMO uyarısı:</span>
                      {item.fomoWarning}
                    </p>
                    <p className="pt-1 text-xs font-semibold text-[#566070]">
                      {item.reflectionQuestion ||
                        'Bu gelişme senin 1 ay, 6 ay veya 3 yıl içindeki hedefini gerçekten değiştiriyor mu?'}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}

          {economySources.length > 0 && (
            <section className="rounded-3xl bg-[#F3EDE2] p-4">
              <p className="text-xs font-semibold text-[#566070]">Kaynak bağlantıları</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                {economySources.map((src, i) => (
                  <a
                    key={i}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#235D8F] hover:underline"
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

      <LegalFooterNote compact />
    </div>
  );
}
