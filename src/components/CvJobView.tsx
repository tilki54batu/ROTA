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

const RUBRIC_PREVIEW = [
  { label: 'Etki ve gerçek sayılar', max: 30, desc: 'Ölçülen sonuç var mı?' },
  { label: 'Hedef role uyum', max: 25, desc: 'Doğru deneyimler öne çıkıyor mu?' },
  { label: 'Netlik ve düzen', max: 20, desc: 'İlk bakışta okunuyor mu?' },
  { label: 'Anahtar kelimeler & ATS', max: 25, desc: 'İlan diliyle eşleşiyor mu?' },
];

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
  const [errorContext, setErrorContext] = useState<'cv' | 'offer' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
    setErrorContext(null);

    if (file.size > 4 * 1024 * 1024) {
      setError('Dosya 4 MB’dan küçük olmalı.');
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isTxt = file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');

    if (!isPdf && !isTxt) {
      setError('Şimdilik sadece PDF veya TXT yükleyebilirsin; ya da metni doğrudan yapıştır.');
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
    setErrorContext(null);
    if (!uploadedFile?.base64 && cvText.trim().length < 25) {
      setError('Bir PDF/TXT dosyası yükle ya da en az birkaç satırlık CV metni yapıştır.');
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
      setErrorContext('cv');
    } finally {
      setLoading(false);
    }
  };

  const runOfferCompare = async () => {
    setError(null);
    setErrorContext(null);
    setOfferLoading(true);
    try {
      const result = await rotaApi.compareOffers(currentJob, newOffer, profile);
      setOfferResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Teklif karşılaştırması yapılamadı.');
      setErrorContext('offer');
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
        <p className="text-xs font-semibold text-[#566070]">CV ve İş Bulma</p>
        <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-[#1E2430] sm:text-3xl">
          Uydurma başarı yok. Gerçek kanıtla güçlendir.
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#566070]">
          CV’ni 100 üzerinden puanla, 14 günlük planını takip et ve iş tekliflerini yol/yemek/zaman
          dahil gerçek saatlik kazançla kıyasla.
        </p>
      </header>

      {/* Segmented Control */}
      <div className="flex gap-1.5 rounded-2xl bg-[#F3EDE2] p-1.5">
        {(
          [
            { id: 'cv', label: 'CV Analizi' },
            { id: 'plan', label: '14 Gün & Mülakat' },
            { id: 'offer', label: 'Teklif Kıyasla' },
          ] as Array<{ id: SubTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSubTab(tab.id);
              setError(null);
            }}
            className={`min-h-[42px] flex-1 rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
              subTab === tab.id
                ? 'bg-[#FFFFFF] text-[#1E2430] shadow-xs'
                : 'text-[#566070] hover:text-[#1E2430]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={
            errorContext === 'cv'
              ? () => void runCvAnalysis()
              : errorContext === 'offer'
                ? () => void runOfferCompare()
                : undefined
          }
        />
      )}

      {subTab === 'cv' && (
        <div className="space-y-6">
          <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cv-role" className="text-xs font-semibold text-[#566070]">
                  Hedeflediğin pozisyon
                </label>
                <input
                  id="cv-role"
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Örn: Dijital Pazarlama Uzmanı"
                  className="mt-1.5 min-h-[44px] w-full rounded-2xl bg-[#FBF7F0] px-4 text-sm text-[#1E2430] focus:outline-none focus:ring-2 focus:ring-[#1E2430]/15"
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#566070]">PDF veya TXT dosyası yükle</p>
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
                    className="flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D6CEC0] bg-[#FBF7F0] px-4 text-sm font-medium text-[#1E2430] hover:border-[#1E2430]"
                  >
                    <Upload className="h-4 w-4 shrink-0 text-[#566070]" aria-hidden="true" />
                    <span className="truncate">
                      {uploadedFile ? uploadedFile.name : 'Dosya seç (PDF / TXT · 4 MB)'}
                    </span>
                  </button>
                  {uploadedFile && (
                    <button
                      type="button"
                      aria-label="Dosyayı kaldır"
                      onClick={clearUploadedFile}
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-2xl bg-[#FCE2DA] text-[#B84A2C]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="cv-text" className="text-xs font-semibold text-[#566070]">
                  Veya CV metnini buraya yapıştır
                </label>
                <button
                  type="button"
                  onClick={() => {
                    clearUploadedFile();
                    setCvText(SAMPLE_CV_TEXT);
                  }}
                  className="text-xs font-semibold text-[#235D8F] hover:underline"
                >
                  Örnek CV doldur
                </button>
              </div>
              <textarea
                id="cv-text"
                rows={5}
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder="Deneyimlerini, eğitimini, becerilerini ve projelerini yapıştır..."
                className="mt-1.5 w-full rounded-2xl bg-[#FBF7F0] p-4 text-sm leading-relaxed text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#1E2430]/15"
              />
              <p className="mt-1 text-right font-mono-num text-[11px] text-[#7A828F]">
                {cvText.length} karakter
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#6B7380]">
                Vermediğin hiçbir sayısal başarı uydurulmaz; eksik veriler dürüstçe gösterilir.
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={() => void runCvAnalysis()}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-6 text-sm font-semibold text-[#FBF7F0] hover:bg-[#313A4B] disabled:opacity-50 whitespace-nowrap"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                CV’mi puanla
              </button>
            </div>
          </section>

          {loading && (
            <LoadingPanel
              title="CV’n 4 kriterde inceleniyor..."
              subtitle="Etki, rol uyumu, netlik, ATS ve 14 günlük plan hazırlanıyor."
            />
          )}

          {!cvAnalysis && !loading && (
            <section className="rounded-3xl bg-[#F3EDE2] p-5 sm:p-6">
              <p className="text-xs font-bold text-[#566070]">Puanlama nasıl yapılıyor? (100 puan)</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {RUBRIC_PREVIEW.map((item) => (
                  <div key={item.label} className="rounded-2xl bg-white p-4">
                    <span className="font-mono-num text-lg font-bold text-[#1E2430]">
                      {item.max}
                    </span>
                    <p className="mt-1 text-sm font-semibold text-[#1E2430]">{item.label}</p>
                    <p className="mt-0.5 text-xs text-[#6B7380]">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {cvAnalysis && (
            <div className="space-y-5">
              <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <ScoreRing score={cvAnalysis.totalScore} size={118} label="Genel Puan" />
                  <div className="flex-1 space-y-3">
                    <div className="text-xs text-[#6B7380]">
                      Hedef rol:{' '}
                      <span className="font-semibold text-[#1E2430]">{cvAnalysis.targetRole}</span>
                      {cvAnalysis.fileName ? ` · ${cvAnalysis.fileName}` : ''}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {rubrics.map((r) => (
                        <div key={r.label}>
                          <div className="flex justify-between text-xs">
                            <span className="text-[#434954]">{r.label}</span>
                            <span className="font-mono-num font-bold text-[#1E2430]">
                              {r.val}/{r.max}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F3EDE2]">
                            <div
                              className="h-full rounded-full bg-[#2E8B57] transition-all duration-300"
                              style={{ width: `${(r.val / r.max) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-3xl bg-[#D8F0E1]/70 p-5">
                  <h2 className="font-display text-base font-bold text-[#1D6B45]">Güçlü yönler</h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#1E2430]">
                    {cvAnalysis.strengths.map((s, i) => (
                      <li key={i} className="leading-relaxed">· {s}</li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-3xl bg-[#FAF1B6]/75 p-5">
                  <h2 className="font-display text-base font-bold text-[#554F24]">
                    Eksik bilgiler (sayı uydurmadan)
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#1E2430]">
                    {cvAnalysis.missingInfo.map((s, i) => (
                      <li key={i} className="leading-relaxed">· {s}</li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                <section className="rounded-3xl bg-[#FCE2DA]/65 p-5">
                  <h3 className="text-sm font-bold text-[#A62E2E]">Kırmızı bayraklar</h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#3B1813]">
                    {cvAnalysis.redFlags.length > 0
                      ? cvAnalysis.redFlags.map((item, i) => <li key={i}>· {item}</li>)
                      : <li>Belirgin bir sorun görünmüyor.</li>}
                  </ul>
                </section>
                <section className="rounded-3xl bg-[#FFFFFF] p-5">
                  <h3 className="text-sm font-bold text-[#1E2430]">Gereksiz cümleler</h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#434954]">
                    {cvAnalysis.fluffSentences.length > 0
                      ? cvAnalysis.fluffSentences.map((item, i) => <li key={i}>· {item}</li>)
                      : <li>Gereksiz dolgu cümlesi bulunmadı.</li>}
                  </ul>
                </section>
                <section className="rounded-3xl bg-[#FFFFFF] p-5">
                  <h3 className="text-sm font-bold text-[#1E2430]">Belirsiz tanımlar</h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#434954]">
                    {cvAnalysis.vagueDescriptions.length > 0
                      ? cvAnalysis.vagueDescriptions.map((item, i) => <li key={i}>· {item}</li>)
                      : <li>Görev tanımları yeterince net.</li>}
                  </ul>
                </section>
              </div>

              <section className="rounded-3xl bg-[#D8ECFC]/60 p-5">
                <h2 className="font-display text-base font-bold text-[#1E2430]">
                  İlanlarda sık aranan kelimeler
                </h2>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#235D8F]">
                  {cvAnalysis.targetKeywords.join('  ·  ')}
                </p>
              </section>

              <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
                <h2 className="font-display text-lg font-bold text-[#1E2430]">
                  Önce / Sonra örnekleri
                </h2>
                <div className="mt-4 divide-y divide-[#1E2430]/8">
                  {cvAnalysis.beforeAfterExamples.map((ex, i) => (
                    <div key={i} className="grid gap-3 py-4 first:pt-0 last:pb-0 lg:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold text-[#B84A2C]">Önce</p>
                        <p className="mt-1 text-sm text-[#566070]">{ex.before}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#1D6B45]">Sonra (dürüst şablon)</p>
                        <p className="mt-1 text-sm font-medium text-[#1E2430]">{ex.after}</p>
                        <p className="mt-1 text-xs text-[#6B7380]">Gerekli veri: {ex.note}</p>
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
        <div className="space-y-5">
          {cvAnalysis ? (
            <>
              <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-[#1E2430]">
                    14 günlük iş arama planı
                  </h2>
                  <span className="font-mono-num text-xs font-semibold text-[#566070]">
                    {cvAnalysis.fourteenDayPlan.filter((p) => p.done).length}/
                    {cvAnalysis.fourteenDayPlan.length}
                  </span>
                </div>
                <ul className="mt-4 divide-y divide-[#1E2430]/8">
                  {cvAnalysis.fourteenDayPlan.map((item, idx) => (
                    <li key={idx} className="py-2.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => onTogglePlanDay(idx)}
                        className="flex min-h-[44px] w-full items-start gap-3 text-left"
                      >
                        {item.done ? (
                          <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#1D6B45]" aria-hidden="true" />
                        ) : (
                          <Square className="mt-0.5 h-5 w-5 shrink-0 text-[#9AA2AF]" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-mono-num text-xs font-semibold text-[#235D8F]">
                            {item.day} · {item.channel}
                          </p>
                          <p
                            className={`mt-0.5 text-sm leading-relaxed ${
                              item.done ? 'text-[#8A92A0] line-through' : 'text-[#1E2430]'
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

              <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
                <h2 className="font-display text-lg font-bold text-[#1E2430]">
                  Muhtemel mülakat soruları
                </h2>
                <div className="mt-4 divide-y divide-[#1E2430]/8">
                  {cvAnalysis.interviewQuestions.map((q, idx) => (
                    <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                      <p className="text-sm font-bold text-[#1E2430]">{q.question}</p>
                      <p className="mt-1 text-xs font-semibold text-[#235D8F]">
                        Neyi ölçer: {q.whatTheyCheck}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#434954]">İpucu: {q.hint}</p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <div className="rounded-3xl bg-[#F3EDE2] p-8 text-center">
              <p className="text-sm text-[#434954]">
                Önce <span className="font-bold text-[#1E2430]">CV Analizi</span> sekmesinde CV’ni
                puanla; 14 günlük plan ve mülakat soruları burada açılır.
              </p>
            </div>
          )}
        </div>
      )}

      {subTab === 'offer' && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            {(
              [
                { state: currentJob, setter: setCurrentJob, title: 'Mevcut işin', bg: 'bg-[#FFFFFF]' },
                { state: newOffer, setter: setNewOffer, title: 'Yeni iş teklifi', bg: 'bg-[#D8ECFC]/50' },
              ] as const
            ).map(({ state: job, setter, title, bg }) => (
              <section key={title} className={`rounded-3xl ${bg} p-5 space-y-3`}>
                <h2 className="font-display text-base font-bold text-[#1E2430]">{title}</h2>
                <input
                  type="text"
                  value={job.label}
                  onChange={(e) => setter({ ...job, label: e.target.value })}
                  placeholder="Şirket / pozisyon adı"
                  className="min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3.5 text-sm text-[#1E2430]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-[#566070]">Net maaş (TL)</label>
                    <input
                      type="number"
                      min={0}
                      value={job.netSalary}
                      onChange={(e) => setter({ ...job, netSalary: Number(e.target.value) || 0 })}
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3 text-sm text-[#1E2430]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#566070]">Aylık yemek (TL)</label>
                    <input
                      type="number"
                      min={0}
                      value={job.monthlyFoodValue}
                      onChange={(e) =>
                        setter({ ...job, monthlyFoodValue: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3 text-sm text-[#1E2430]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#566070]">Cebinden yol (TL)</label>
                    <input
                      type="number"
                      min={0}
                      value={job.monthlyTransport}
                      onChange={(e) =>
                        setter({ ...job, monthlyTransport: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3 text-sm text-[#1E2430]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#566070]">Haftalık saat</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={job.weeklyHours}
                      onChange={(e) => setter({ ...job, weeklyHours: Number(e.target.value) || 45 })}
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3 text-sm text-[#1E2430]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#566070]">Günlük yol (dk)</label>
                    <input
                      type="number"
                      min={0}
                      value={job.commuteMinutesPerDay}
                      onChange={(e) =>
                        setter({ ...job, commuteMinutesPerDay: Number(e.target.value) || 0 })
                      }
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3 text-sm text-[#1E2430]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#566070]">Uzaktan gün (0–5)</label>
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
                      className="font-mono-num mt-1 min-h-[42px] w-full rounded-2xl bg-[#FBF7F0] px-3 text-sm text-[#1E2430]"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#566070]">
                    Gelişim beklentisi ({job.growthRating}/5)
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={job.growthRating}
                    onChange={(e) => setter({ ...job, growthRating: Number(e.target.value) })}
                    className="mt-1 w-full accent-[#1E2430]"
                  />
                </div>
              </section>
            ))}
          </div>

          <section className="rounded-3xl bg-[#F3EDE2] p-5">
            <p className="mb-3 text-xs font-semibold text-[#566070]">
              Anlık hesaplama önizlemesi (yol + yemek + ulaşım süresi dahil)
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#6B7380]">{currentJob.label || 'Mevcut iş'}</p>
                <p className="font-mono-num mt-1 text-base font-bold text-[#1E2430]">
                  {formatTRY(curLive.netValue)}/ay · {formatTRY(curLive.realHourly)}/sa
                </p>
                <p className="font-mono-num text-[11px] text-[#6B7380]">
                  Aylık yol: {curLive.monthlyCommuteHours} saat
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7380]">{newOffer.label || 'Yeni teklif'}</p>
                <p className="font-mono-num mt-1 text-base font-bold text-[#235D8F]">
                  {formatTRY(offLive.netValue)}/ay · {formatTRY(offLive.realHourly)}/sa
                </p>
                <p className="font-mono-num text-[11px] text-[#6B7380]">
                  Aylık yol: {offLive.monthlyCommuteHours} saat
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7380]">Net fark</p>
                <p
                  className={`font-mono-num mt-1 text-base font-bold ${
                    offLive.netValue - curLive.netValue >= 0 ? 'text-[#1D6B45]' : 'text-[#A62E2E]'
                  }`}
                >
                  {offLive.netValue - curLive.netValue >= 0 ? '+' : ''}
                  {formatTRY(offLive.netValue - curLive.netValue)}/ay
                </p>
                <p className="font-mono-num text-[11px] text-[#6B7380]">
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
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#1E2430] px-6 text-sm font-semibold text-[#FBF7F0] hover:bg-[#313A4B] disabled:opacity-50"
          >
            <Scale className="h-4 w-4" aria-hidden="true" />
            Gerçek kazancı karşılaştır
          </button>

          {offerLoading && (
            <LoadingPanel title="İki seçenek yol, yemek ve saat bazında kıyaslanıyor..." />
          )}

          {offerResult && (
            <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[#1E2430]">
                  Karşılaştırma sonucu
                </h3>
                <RiskIndicator level={offerResult.riskLevel} />
              </div>

              <div className="grid gap-4 border-y border-[#1E2430]/8 py-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[#6B7380]">Aylık net fark</p>
                  <p
                    className={`font-mono-num mt-1 text-xl font-bold ${
                      offerResult.monthlyNetDifference >= 0 ? 'text-[#1D6B45]' : 'text-[#A62E2E]'
                    }`}
                  >
                    {offerResult.monthlyNetDifference >= 0 ? '+' : ''}
                    {formatTRY(offerResult.monthlyNetDifference)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7380]">Mevcut saatlik</p>
                  <p className="font-mono-num mt-1 text-xl font-bold text-[#1E2430]">
                    {formatTRY(offerResult.currentRealHourly)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B7380]">Yeni teklif saatlik</p>
                  <p className="font-mono-num mt-1 text-xl font-bold text-[#235D8F]">
                    {formatTRY(offerResult.offerRealHourly)}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#3D4554]">{offerResult.verdict}</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold text-[#566070]">Gözden kaçabilen noktalar</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-[#434954]">
                    {offerResult.hiddenFactors.map((h, i) => (
                      <li key={i}>· {h}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#235D8F]">İK’ya sorulacak sorular</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-[#434954]">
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

      <LegalFooterNote compact />
    </div>
  );
}
