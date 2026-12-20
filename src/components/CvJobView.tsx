import React, { useRef, useState } from 'react';
import {
  CheckSquare,
  FileText,
  Scale,
  Square,
  Upload,
  X,
} from 'lucide-react';
import type {
  CvAnalysis,
  JobOfferInput,
  OfferComparisonResult,
  UserProfile,
} from '../types/rota';
import { rotaApi } from '../lib/api';
import { formatTRY } from '../lib/storage';
import {
  ErrorBanner,
  LegalFooterNote,
  LoadingPanel,
  RiskIndicator,
  ScoreRing,
} from './ui/RotaPrimitives';

type SubTab = 'cv' | 'plan' | 'offer';

const SAMPLE_CV_TEXT = `Mert Yılmaz
İstanbul | İletişim: ornek@mail.com
Özet: Müşteri operasyonlarında çalışıyorum, dijital pazarlamaya geçmek istiyorum. Takım çalışmasına yatkın, öğrenmeye açık biriyim.
Deneyim:
- Müşteri Operasyon Uzmanı (2023 - Günümüz): Müşteri taleplerini karşıladım, rapor hazırladım ve sosyal medya ekibine destek verdim.
- Stajyer (2022 - 2023): Excel tablolarını güncelledim, içerik takibi yaptım.
Eğitim: İşletme Lisans (2022)
Beceriler: Excel, Canva, Video kurgu, İletişim, İngilizce (Orta)`;

const EMPTY_OFFER: JobOfferInput = {
  label: 'Yeni Teklif',
  netSalary: 44000,
  monthlyTransport: 2000,
  monthlyFoodValue: 4500,
  weeklyHours: 45,
  commuteMinutesPerDay: 90,
  remoteDaysPerWeek: 2,
  growthRating: 4,
  notes: '',
};

function calcLiveMetrics(job: JobOfferInput) {
  const netValue = job.netSalary + job.monthlyFoodValue - job.monthlyTransport;
  const officeDays = Math.max(0, 5 - job.remoteDaysPerWeek);
  const monthlyCommuteHours = (job.commuteMinutesPerDay * officeDays * 4.33) / 60;
  const totalHours = Math.max(1, job.weeklyHours * 4.33 + monthlyCommuteHours);
  return {
    netValue: Math.round(netValue),
    realHourly: Math.round(netValue / totalHours),
    monthlyCommuteHours: Math.round(monthlyCommuteHours),
  };
}

export function CvJobView({
  profile,
  cvAnalysis,
  onSaveCvAnalysis,
  onTogglePlanDay,
}: {
  profile: UserProfile;
  cvAnalysis: CvAnalysis | null;
  onSaveCvAnalysis: (analysis: CvAnalysis) => void;
  onTogglePlanDay: (index: number) => void;
}) {
  const [subTab, setSubTab] = useState<SubTab>('cv');
  const [targetRole, setTargetRole] = useState(
    profile.targetRole || 'Dijital Pazarlama Uzmanı'
  );
  const [cvText, setCvText] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Offer compare state
  const [currentJob, setCurrentJob] = useState<JobOfferInput>({
    label: profile.currentRole || 'Mevcut İş',
    netSalary: profile.monthlyNetIncome || 34000,
    monthlyTransport: 1800,
    monthlyFoodValue: 3500,
    weeklyHours: 45,
    commuteMinutesPerDay: 80,
    remoteDaysPerWeek: 0,
    growthRating: 2,
    notes: '',
  });
  const [newOffer, setNewOffer] = useState<JobOfferInput>({ ...EMPTY_OFFER });
  const [offerResult, setOfferResult] = useState<OfferComparisonResult | null>(null);
  const [offerLoading, setOfferLoading] = useState(false);

  const curLive = calcLiveMetrics(currentJob);
  const offLive = calcLiveMetrics(newOffer);

  const clearUploadedFile = () => {
    setUploadedFile(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > 4 * 1024 * 1024) {
      setError('Dosya 4 MB’dan küçük olmalı.');
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isTxt = file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');

    if (!isPdf && !isTxt) {
      setError('Şu an yalnızca PDF veya TXT dosyası yükleyebilirsin; ya da metni doğrudan yapıştır.');
      return;
    }

    if (isTxt) {
      const reader = new FileReader();
      reader.onload = () => {
        setCvText(String(reader.result || ''));
        setUploadedFile({ name: file.name, mimeType: 'text/plain', base64: '' });
      };
      reader.readAsText(file, 'utf-8');
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        setUploadedFile({ name: file.name, mimeType: 'application/pdf', base64 });
      };
      reader.readAsDataURL(file);
    }
  };

  const runCvAnalysis = async () => {
    setError(null);
    if (!uploadedFile?.base64 && cvText.trim().length < 25) {
      setError('Lütfen bir PDF/TXT dosyası yükle veya en az birkaç satırlık CV metni yapıştır.');
      return;
    }
    setLoading(true);
    try {
      const result = await rotaApi.analyzeCv({
        cvText: uploadedFile?.mimeType === 'application/pdf' ? '' : cvText,
        fileData: uploadedFile?.mimeType === 'application/pdf' ? uploadedFile.base64 : undefined,
        mimeType: uploadedFile?.mimeType,
        fileName: uploadedFile?.name,
        targetRole: targetRole.trim() || 'Hedef Rol',
        profile,
      });
      onSaveCvAnalysis(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CV analizi yapılamadı.');
    } finally {
      setLoading(false);
    }
  };

  const runOfferCompare = async () => {
    setError(null);
    setOfferLoading(true);
    try {
      const result = await rotaApi.compareOffers(currentJob, newOffer, profile);
      setOfferResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Teklif karşılaştırması yapılamadı.');
    } finally {
      setOfferLoading(false);
    }
  };

  const rubrics = cvAnalysis
    ? [
        { label: 'Etki ve sayısal kanıt', val: cvAnalysis.impactScore, max: 30 },
        { label: 'Hedef role uyum', val: cvAnalysis.roleFitScore, max: 25 },
        { label: 'Netlik ve yapı', val: cvAnalysis.clarityScore, max: 20 },
        { label: 'Anahtar kelime ve ATS', val: cvAnalysis.atsScore, max: 25 },
      ]
    : [];

  return (
    <div className="space-y-6 pb-8">
      <header>
        <p className="text-xs font-medium text-sky-400">CV ve İş Bulma</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
          Uydurma başarı yok. Gerçek kanıtla güçlendir.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          CV’ni 100 üzerinden puanla, eksik verileri gör, 14 günlük iş arama planını takip et ve
          yeni iş tekliflerini yol/yemek/zaman dahil net saatlik kazançla karşılaştır.
        </p>
      </header>

      {/* Segmented Control */}
      <div className="flex gap-1 rounded-xl border border-slate-800/80 bg-[#0E1526] p-1">
        {(
          [
            { id: 'cv', label: 'CV Analizi' },
            { id: 'plan', label: '14 Gün & Mülakat' },
            { id: 'offer', label: 'Teklif Karşılaştır' },
          ] as Array<{ id: SubTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[42px] flex-1 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
              subTab === tab.id
                ? 'bg-[#18233C] text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} />}

      {subTab === 'cv' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cv-role" className="text-xs font-medium text-slate-300">
                  Hedeflediğin pozisyon
                </label>
                <input
                  id="cv-role"
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Örn: Dijital Pazarlama Uzmanı"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-300">PDF veya TXT dosyası yükle</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.txt,application/pdf,text/plain"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="mt-1.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-dashed border-slate-600 bg-[#070B14] px-4 text-sm font-medium text-slate-200 hover:border-sky-400 min-w-0"
                  >
                    <Upload className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                    <span className="truncate">
                      {uploadedFile ? uploadedFile.name : 'Dosya seç (PDF / TXT · maks 4 MB)'}
                    </span>
                  </button>
                  {uploadedFile && (
                    <button
                      type="button"
                      aria-label="Dosyayı kaldır"
                      onClick={clearUploadedFile}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-[#070B14] text-slate-300 hover:border-rose-400 hover:text-rose-300"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="cv-text" className="text-xs font-medium text-slate-300">
                  Veya CV metnini buraya yapıştır
                </label>
                <button
                  type="button"
                  onClick={() => {
                    clearUploadedFile();
                    setCvText(SAMPLE_CV_TEXT);
                  }}
                  className="text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  Örnek CV metni doldur
                </button>
              </div>
              <textarea
                id="cv-text"
                rows={5}
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder="İş deneyimlerin, eğitim bilgilerin, becerilerin ve projelerini yapıştır..."
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070B14] p-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <p className="mt-1 text-right font-mono-num text-[11px] text-slate-500">
                {cvText.length} karakter
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-400">
                ROTA vermediğin hiçbir sayısal başarıyı uydurmaz; eksik verileri açıkça söyler.
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={() => void runCvAnalysis()}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50 whitespace-nowrap"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                CV’mi puanla
              </button>
            </div>
          </section>

          {loading && (
            <LoadingPanel
              title="CV’n 4 kriterde inceleniyor..."
              subtitle="Etki, rol uyumu, netlik, ATS uyumu ve 14 günlük iş arama planı hazırlanıyor."
            />
          )}

          {cvAnalysis && (
            <div className="space-y-6">
              {/* Score Overview */}
              <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <ScoreRing score={cvAnalysis.totalScore} size={118} label="Genel Puan" />
                  <div className="flex-1 space-y-3">
                    <div className="text-xs text-slate-400">
                      Hedef rol: <span className="text-slate-200">{cvAnalysis.targetRole}</span>
                      {cvAnalysis.fileName ? ` · ${cvAnalysis.fileName}` : ''}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {rubrics.map((r) => (
                        <div key={r.label}>
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-300">{r.label}</span>
                            <span className="font-mono-num text-slate-100">
                              {r.val}/{r.max}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full bg-sky-400 transition-all duration-300"
                              style={{ width: `${(r.val / r.max) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
                  <h2 className="font-display text-base font-semibold text-emerald-400">
                    Güçlü yönler
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-slate-200">
                    {cvAnalysis.strengths.map((s, i) => (
                      <li key={i} className="leading-relaxed">· {s}</li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-2xl border border-orange-500/25 bg-[#0E1526] p-5">
                  <h2 className="font-display text-base font-semibold text-orange-400">
                    Eksik bilgiler (sayı uydurmadan)
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-slate-200">
                    {cvAnalysis.missingInfo.map((s, i) => (
                      <li key={i} className="leading-relaxed">· {s}</li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
                  <h3 className="text-sm font-semibold text-rose-400">Kırmızı bayraklar</h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                    {cvAnalysis.redFlags.length > 0
                      ? cvAnalysis.redFlags.map((item, i) => <li key={i}>· {item}</li>)
                      : <li>Belirgin bir kırmızı bayrak tespit edilmedi.</li>}
                  </ul>
                </section>
                <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
                  <h3 className="text-sm font-semibold text-slate-200">Gereksiz cümleler</h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                    {cvAnalysis.fluffSentences.length > 0
                      ? cvAnalysis.fluffSentences.map((item, i) => <li key={i}>· {item}</li>)
                      : <li>Gereksiz dolgu cümlesi bulunmadı.</li>}
                  </ul>
                </section>
                <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
                  <h3 className="text-sm font-semibold text-slate-200">Belirsiz görev tanımları</h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                    {cvAnalysis.vagueDescriptions.length > 0
                      ? cvAnalysis.vagueDescriptions.map((item, i) => <li key={i}>· {item}</li>)
                      : <li>Görev tanımları yeterince net.</li>}
                  </ul>
                </section>
              </div>

              {/* Target Keywords */}
              <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5">
                <h2 className="font-display text-base font-semibold text-slate-50">
                  Hedef role uygun anahtar kelimeler
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-sky-300">
                  {cvAnalysis.targetKeywords.join('  ·  ')}
                </p>
              </section>

              {/* Before / After */}
              <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-slate-50">
                  Önce / Sonra örnekleri
                </h2>
                <div className="mt-4 divide-y divide-slate-800/70">
                  {cvAnalysis.beforeAfterExamples.map((ex, i) => (
                    <div key={i} className="grid gap-3 py-4 first:pt-0 last:pb-0 lg:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium text-rose-400">Önce</p>
                        <p className="mt-1 text-sm text-slate-400">{ex.before}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-emerald-400">Sonra (dürüst şablon)</p>
                        <p className="mt-1 text-sm text-slate-100">{ex.after}</p>
                        <p className="mt-1 text-xs text-slate-400">Gerekli veri: {ex.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {subTab === 'plan' && (
        <div className="space-y-6">
          {cvAnalysis ? (
            <>
              <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-slate-50">
                    14 günlük iş arama planı
                  </h2>
                  <span className="font-mono-num text-xs text-slate-400">
                    {cvAnalysis.fourteenDayPlan.filter((p) => p.done).length}/
                    {cvAnalysis.fourteenDayPlan.length} tamamlandı
                  </span>
                </div>
                <ul className="mt-4 divide-y divide-slate-800/70">
                  {cvAnalysis.fourteenDayPlan.map((item, idx) => (
                    <li key={idx} className="py-2.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => onTogglePlanDay(idx)}
                        className="flex min-h-[44px] w-full items-start gap-3 text-left"
                      >
                        {item.done ? (
                          <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-mono-num text-sky-400">
                            {item.day} · {item.channel}
                          </p>
                          <p
                            className={`mt-0.5 text-sm leading-relaxed ${
                              item.done ? 'text-slate-500 line-through' : 'text-slate-100'
                            }`}
                          >
                            {item.task}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-slate-50">
                  Muhtemel mülakat soruları
                </h2>
                <div className="mt-4 divide-y divide-slate-800/70">
                  {cvAnalysis.interviewQuestions.map((q, idx) => (
                    <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                      <p className="text-sm font-semibold text-slate-100">{q.question}</p>
                      <p className="mt-1 text-xs text-sky-400">Neyi ölçer: {q.whatTheyCheck}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">İpucu: {q.hint}</p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-8 text-center">
              <p className="text-sm text-slate-300">
                Önce <span className="font-semibold text-white">CV Analizi</span> sekmesinde CV’ni
                değerlendir; sana özel 14 günlük iş arama planı ve mülakat soruları burada açılır.
              </p>
            </div>
          )}
        </div>
      )}

      {subTab === 'offer' && (
        <div className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-2">
            {(
              [
                { state: currentJob, setter: setCurrentJob, title: 'Mevcut işin' },
                { state: newOffer, setter: setNewOffer, title: 'Yeni iş teklifi' },
              ] as const
            ).map(({ state: job, setter, title }) => (
              <section
                key={title}
                className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 space-y-3"
              >
                <h2 className="font-display text-base font-semibold text-slate-50">{title}</h2>
                <input
                  type="text"
                  value={job.label}
                  onChange={(e) => setter({ ...job, label: e.target.value })}
                  placeholder="Şirket / pozisyon adı"
                  className="min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400">Net maaş (TL)</label>
                    <input
                      type="number"
                      min={0}
                      value={job.netSalary}
                      onChange={(e) => setter({ ...job, netSalary: Number(e.target.value) || 0 })}
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Aylık yemek değeri (TL)</label>
                    <input
                      type="number"
                      min={0}
                      value={job.monthlyFoodValue}
                      onChange={(e) =>
                        setter({ ...job, monthlyFoodValue: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Cebinden yol (TL/ay)</label>
                    <input
                      type="number"
                      min={0}
                      value={job.monthlyTransport}
                      onChange={(e) =>
                        setter({ ...job, monthlyTransport: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Haftalık çalışma saati</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={job.weeklyHours}
                      onChange={(e) => setter({ ...job, weeklyHours: Number(e.target.value) || 45 })}
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Günlük yol (dk gidiş+dönüş)</label>
                    <input
                      type="number"
                      min={0}
                      value={job.commuteMinutesPerDay}
                      onChange={(e) =>
                        setter({ ...job, commuteMinutesPerDay: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Uzaktan gün / hafta (0–5)</label>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={job.remoteDaysPerWeek}
                      onChange={(e) =>
                        setter({
                          ...job,
                          remoteDaysPerWeek: Math.max(0, Math.min(5, Number(e.target.value) || 0)),
                        })
                      }
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-400">
                    Gelişim ve öğrenme beklentisi ({job.growthRating}/5)
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={job.growthRating}
                    onChange={(e) => setter({ ...job, growthRating: Number(e.target.value) })}
                    className="mt-1 w-full accent-orange-500"
                  />
                </div>
              </section>
            ))}
          </div>

          <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-4 sm:p-5">
            <p className="text-xs text-slate-400 mb-3">
              Anlık hesaplama önizlemesi (yol + yemek + ulaşım süresi dahil)
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-400">{currentJob.label || 'Mevcut iş'}</p>
                <p className="font-mono-num mt-1 text-base font-semibold text-slate-100">
                  {formatTRY(curLive.netValue)}/ay · {formatTRY(curLive.realHourly)}/saat
                </p>
                <p className="text-[11px] text-slate-500 font-mono-num">
                  Aylık yol: {curLive.monthlyCommuteHours} saat
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">{newOffer.label || 'Yeni teklif'}</p>
                <p className="font-mono-num mt-1 text-base font-semibold text-sky-300">
                  {formatTRY(offLive.netValue)}/ay · {formatTRY(offLive.realHourly)}/saat
                </p>
                <p className="text-[11px] text-slate-500 font-mono-num">
                  Aylık yol: {offLive.monthlyCommuteHours} saat
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Net fark</p>
                <p
                  className={`font-mono-num mt-1 text-base font-semibold ${
                    offLive.netValue - curLive.netValue >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {offLive.netValue - curLive.netValue >= 0 ? '+' : ''}
                  {formatTRY(offLive.netValue - curLive.netValue)}/ay
                </p>
                <p className="text-[11px] text-slate-500 font-mono-num">
                  Saatlik: {offLive.realHourly - curLive.realHourly >= 0 ? '+' : ''}
                  {formatTRY(offLive.realHourly - curLive.realHourly)}
                </p>
              </div>
            </div>
          </section>

          <button
            type="button"
            disabled={offerLoading}
            onClick={() => void runOfferCompare()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50"
          >
            <Scale className="h-4 w-4" aria-hidden="true" />
            Gerçek kazancı karşılaştır
          </button>

          {offerLoading && (
            <LoadingPanel title="İki seçenek yol, yemek ve saat bazında kıyaslanıyor..." />
          )}

          {offerResult && (
            <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-slate-50">
                  Karşılaştırma sonucu
                </h3>
                <RiskIndicator level={offerResult.riskLevel} />
              </div>

              <div className="grid gap-4 sm:grid-cols-3 border-y border-slate-800/70 py-4">
                <div>
                  <p className="text-xs text-slate-400">Aylık net fark</p>
                  <p
                    className={`font-mono-num mt-1 text-xl font-semibold ${
                      offerResult.monthlyNetDifference >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {offerResult.monthlyNetDifference >= 0 ? '+' : ''}
                    {formatTRY(offerResult.monthlyNetDifference)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Mevcut saatlik (yol dahil)</p>
                  <p className="font-mono-num mt-1 text-xl font-semibold text-slate-100">
                    {formatTRY(offerResult.currentRealHourly)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Yeni teklif saatlik (yol dahil)</p>
                  <p className="font-mono-num mt-1 text-xl font-semibold text-sky-300">
                    {formatTRY(offerResult.offerRealHourly)}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-200">{offerResult.verdict}</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-400">Gözden kaçabilen noktalar</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
                    {offerResult.hiddenFactors.map((h, i) => (
                      <li key={i}>· {h}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-sky-400">İK’ya sorulacak sorular</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
                    {offerResult.questionsToAskHR.map((q, i) => (
                      <li key={i}>· {q}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      <LegalFooterNote />
    </div>
  );
}
