import React, { useEffect, useState } from 'react';
import { Clock, Pause, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import type { DeferredImpulse, MoodType, UserProfile } from '../types/rota';
import { rotaApi } from '../lib/api';
import { detectCrisisSignals } from '../lib/crisis';
import {
  CrisisAlertCard,
  ErrorBanner,
  ImageWithFallback,
  LegalFooterNote,
  LoadingPanel,
} from './ui/RotaPrimitives';

const CALM_IMG = '/src/assets/images/rota_calm_horizon_1797784132359.jpg';

const CALM_EMOTIONS: MoodType[] = [
  'Kaygılı',
  'Öfkeli',
  'Tükenmiş',
  'Umutsuz',
  'Kararsız',
  'Aşırı heyecanlı',
  'Uyuşmuş',
];

const IMPULSE_OPTIONS = [
  'İşten hemen istifa etme',
  'Büyük borca girme',
  'Kayıt dışı işe girme',
  'İlişkiyi öfkeyle bitirme',
  'Birikimi tek kararda harcama',
  'Kriz anında önemli mesaj gönderme',
];

export function CalmView({
  profile,
  deferredImpulses,
  onMoodChange,
  onDeferImpulse,
}: {
  profile: UserProfile;
  deferredImpulses: DeferredImpulse[];
  onMoodChange: (mood: MoodType) => void;
  onDeferImpulse: (item: DeferredImpulse) => void;
}) {
  const [emotion, setEmotion] = useState<MoodType>(
    CALM_EMOTIONS.includes(profile.currentMood) ? profile.currentMood : 'Kaygılı'
  );
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [running, setRunning] = useState(false);

  const [whatHappened, setWhatHappened] = useState('');
  const [urgentDecision, setUrgentDecision] = useState('');
  const [canWait24h, setCanWait24h] = useState('Evet, 24 saat bekleyebilir');
  const [isSafe, setIsSafe] = useState('Evet, şu an güvendeyim');

  const [aiResponse, setAiResponse] = useState<{
    isCrisis: boolean;
    groundingNote: string;
    pauseReason: string;
    safestSmallStep: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deferredNotice, setDeferredNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!running || secondsLeft <= 0) {
      if (secondsLeft <= 0) setRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, secondsLeft]);

  const combinedText = `${whatHappened} ${urgentDecision}`;
  const localCrisis =
    isSafe === 'Hayır, güvende hissetmiyorum' || detectCrisisSignals(combinedText);

  const breathPhase =
    !running
      ? 'Başlattığında 60 saniyelik yavaşlama akışı başlar'
      : secondsLeft % 8 >= 4
        ? 'Burnundan yavaşça nefes al (4 sn)'
        : 'Ağzından uzun ve sakin ver (4 sn)';

  const handleDefer = (label: string) => {
    const until = new Date(Date.now() + 86400000).toLocaleString('tr-TR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    onDeferImpulse({
      id: `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label,
      note: urgentDecision.trim() || `Duygu: ${emotion}`,
      deferredUntil: until,
      createdAt: new Date().toISOString(),
    });
    setDeferredNotice(`"${label}" kararı 24 saat sonrasına (${until}) ertelendi.`);
  };

  const submitReflection = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await rotaApi.calmCheck({
        emotion,
        whatHappened,
        urgentDecision,
        canWait24h,
        isSafe,
        profile,
      });
      setAiResponse(res);
      onMoodChange(emotion);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Değerlendirme alınamadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Calm Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 min-h-[200px]">
        <ImageWithFallback
          src={CALM_IMG}
          alt="Sakin akşamüstü deniz ufku"
          className="h-full w-full absolute inset-0"
          overlayClassName="bg-gradient-to-t from-[#070B14] via-[#070B14]/55 to-[#0B0F1F]/35"
        />
        <div className="relative p-6 sm:p-8 flex flex-col justify-end min-h-[200px]">
          <p className="text-xs font-medium text-violet-300">Kafam Doldu · Acil Fren</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
            Şu an hiçbir şeyi çözmek zorunda değilsin.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-200">
            Öfke, panik veya tükenmişlik yükseldiğinde verilen kararların çoğu ertesi gün daha
            pahalıya patlar. Önce 60 saniye yavaşla.
          </p>
        </div>
      </section>

      {/* Crisis Immediate Check */}
      {(localCrisis || aiResponse?.isCrisis) && <CrisisAlertCard />}

      {/* 1. Emotion Picker */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold text-slate-50">
          1. Şu an hangi duygu ağır basıyor?
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {CALM_EMOTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setEmotion(item);
                onMoodChange(item);
              }}
              className={`min-h-[42px] rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                emotion === item
                  ? 'border-violet-400/70 bg-violet-500/20 text-violet-100'
                  : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-600'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {/* 2. 60-Second Slowdown Timer + Questions */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-4 border-b border-slate-800/70 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              2. 60 saniyelik yavaşlama akışı
            </h2>
            <p className="mt-1 text-sm text-violet-200">{breathPhase}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-3xl font-semibold text-slate-50">
              00:{String(secondsLeft).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-violet-500 px-4 text-sm font-semibold text-white hover:bg-violet-400 whitespace-nowrap"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Duraklat' : secondsLeft === 0 ? 'Tekrar' : 'Başlat'}
            </button>
            <button
              type="button"
              aria-label="Süreyi sıfırla"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(60);
              }}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="calm-what" className="text-xs font-medium text-slate-300">
              Şu an ne oldu?
            </label>
            <textarea
              id="calm-what"
              rows={2}
              value={whatHappened}
              onChange={(e) => setWhatHappened(e.target.value)}
              placeholder="Tek cümleyle yazman yeterli..."
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070B14] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="calm-decision" className="text-xs font-medium text-slate-300">
              Hangi kararı hemen vermek istiyorsun?
            </label>
            <textarea
              id="calm-decision"
              rows={2}
              value={urgentDecision}
              onChange={(e) => setUrgentDecision(e.target.value)}
              placeholder="Örn: Patrona sert bir mesaj atıp istifa etmek..."
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070B14] p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="calm-wait" className="text-xs font-medium text-slate-300">
              Bu karar 24 saat bekleyebilir mi?
            </label>
            <select
              id="calm-wait"
              value={canWait24h}
              onChange={(e) => setCanWait24h(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              <option>Evet, 24 saat bekleyebilir</option>
              <option>Zor ama bekletebilirim</option>
              <option>Emin değilim</option>
              <option>Gerçekten acil bir durum var</option>
            </select>
          </div>
          <div>
            <label htmlFor="calm-safe" className="text-xs font-medium text-slate-300">
              Şu anda güvende misin?
            </label>
            <select
              id="calm-safe"
              value={isSafe}
              onChange={(e) => setIsSafe(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#070B14] px-3 text-sm text-slate-100"
            >
              <option>Evet, şu an güvendeyim</option>
              <option>Duygusal olarak çok zorlanıyorum</option>
              <option>Hayır, güvende hissetmiyorum</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void submitReflection()}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-violet-400/50 bg-violet-500/15 px-5 text-sm font-semibold text-violet-100 hover:bg-violet-500/25 disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Şimdi yapabileceğim en küçük güvenli adım ne?
        </button>

        {error && <ErrorBanner message={error} />}
        {loading && <LoadingPanel title="Sakin ve kısa bir değerlendirme hazırlanıyor..." />}

        {aiResponse && (
          <div className="rounded-xl border border-violet-400/25 bg-[#121024] p-4 space-y-2.5 text-sm">
            <p className="text-slate-100 leading-relaxed">{aiResponse.groundingNote}</p>
            <p className="text-slate-300 text-xs leading-relaxed">
              Neden beklemeli: {aiResponse.pauseReason}
            </p>
            <p className="pt-1 font-semibold text-emerald-300">
              En küçük güvenli adım: {aiResponse.safestSmallStep}
            </p>
          </div>
        )}
      </section>

      {/* 3. Defer Impulse Decisions */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0E1526] p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold text-slate-50">
          3. Ani kararı 24 saat ertele
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Birini seçip “24 saat fren” kaydı oluştur. Ertesi gün sakin kafayla tekrar bakarsın.
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {IMPULSE_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => handleDefer(item)}
              className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#070B14] px-4 py-2.5 text-left text-sm text-slate-200 transition-colors hover:border-violet-400/50 hover:text-white"
            >
              <span>{item}</span>
              <Clock className="h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
            </button>
          ))}
        </div>

        {deferredNotice && (
          <p className="mt-4 text-xs font-medium text-emerald-300">{deferredNotice}</p>
        )}

        {deferredImpulses.length > 0 && (
          <div className="mt-5 border-t border-slate-800/70 pt-4">
            <p className="text-xs font-medium text-slate-400">Ertelenen kararlar</p>
            <ul className="mt-2.5 divide-y divide-slate-800/60">
              {deferredImpulses.slice(0, 5).map((d) => (
                <li key={d.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
                  <span className="text-slate-200">{d.label}</span>
                  <span className="font-mono-num text-xs text-violet-300">
                    Bitiş: {d.deferredUntil}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <LegalFooterNote />
    </div>
  );
}
