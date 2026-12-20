import React, { useEffect, useState } from 'react';
import { Clock, Pause, Play, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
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

const ILLUS_CALM = '/src/assets/images/rota_illus_calm_1797786150915.jpg';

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
  'Sinirle önemli mesaj gönderme',
];

export function CalmView({
  profile,
  deferredImpulses,
  onMoodChange,
  onDeferImpulse,
  onDeleteImpulse,
}: {
  profile: UserProfile;
  deferredImpulses: DeferredImpulse[];
  onMoodChange: (mood: MoodType) => void;
  onDeferImpulse: (item: DeferredImpulse) => void;
  onDeleteImpulse: (id: string) => void;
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
      ? secondsLeft === 0
        ? '60 saniye bitti. Biraz daha hafif hissediyor musun?'
        : 'Hazır olunca başlat; 60 saniye sadece nefes alacağız.'
      : secondsLeft % 8 >= 4
        ? 'Burnundan yavaşça al (4 sn)'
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
    setDeferredNotice(`“${label}” kararı yarına (${until}) bırakıldı.`);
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
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      {/* Calm Warm Peach Hero */}
      <section className="flex flex-col items-start gap-5 rounded-3xl bg-[#FCE2DA] p-6 sm:flex-row sm:items-center sm:p-7">
        <ImageWithFallback
          src={ILLUS_CALM}
          alt="Sakin nefes alan karakter illüstrasyonu"
          className="h-24 w-24 shrink-0 rounded-3xl sm:h-28 sm:w-28"
          fallbackBg="bg-[#FCE2DA]"
        />
        <div>
          <p className="text-xs font-semibold text-[#6A352C]">Kafam doldu</p>
          <h1 className="mt-1 font-display text-2xl font-bold leading-snug text-[#1E2430] sm:text-3xl">
            Şu an karar vermek zorunda değilsin.
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5A312A]">
            Öfke, panik ya da tükenmişlik yüksekken verilen kararlar ertesi gün daha ağır gelir.
            Önce 60 saniye yavaşlayalım.
          </p>
        </div>
      </section>

      {(localCrisis || aiResponse?.isCrisis) && <CrisisAlertCard />}

      {/* 1. 60-Second Timer */}
      <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E2430]">
              60 saniye nefes molası
            </h2>
            <p className="mt-1 text-sm text-[#566070]">{breathPhase}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono-num text-3xl font-bold text-[#1E2430]">
              00:{String(secondsLeft).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => {
                if (secondsLeft === 0) setSecondsLeft(60);
                setRunning((r) => !r);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#1E2430] px-4 text-sm font-semibold text-[#FBF7F0] whitespace-nowrap"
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
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-[#F3EDE2] text-[#4C5564] hover:text-[#1E2430]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Emotion Picker */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[#1E2430]">
          Şu an en çok ne hissediyorsun?
        </h2>
        <div className="flex flex-wrap gap-2">
          {CALM_EMOTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setEmotion(item);
                onMoodChange(item);
              }}
              className={`min-h-[42px] rounded-2xl px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                emotion === item
                  ? 'bg-[#1E2430] text-[#FBF7F0]'
                  : 'bg-[#F3EDE2] text-[#4C5564] hover:bg-[#FCE2DA] hover:text-[#1E2430]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Quick Unload Form */}
      <section className="rounded-3xl bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#1E2430]">
          İçindekini kısaca boşalt
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="calm-what" className="text-xs font-semibold text-[#566070]">
              Şu an ne oldu?
            </label>
            <textarea
              id="calm-what"
              rows={2}
              value={whatHappened}
              onChange={(e) => setWhatHappened(e.target.value)}
              placeholder="Tek cümle yeter..."
              className="mt-1.5 w-full rounded-2xl bg-[#FBF7F0] p-3.5 text-sm text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#F06A52]/25"
            />
          </div>
          <div>
            <label htmlFor="calm-decision" className="text-xs font-semibold text-[#566070]">
              Hangi kararı hemen vermek istiyorsun?
            </label>
            <textarea
              id="calm-decision"
              rows={2}
              value={urgentDecision}
              onChange={(e) => setUrgentDecision(e.target.value)}
              placeholder="Örn: Sert bir mesaj atıp çıkmak..."
              className="mt-1.5 w-full rounded-2xl bg-[#FBF7F0] p-3.5 text-sm text-[#1E2430] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#F06A52]/25"
            />
          </div>
          <div>
            <label htmlFor="calm-wait" className="text-xs font-semibold text-[#566070]">
              24 saat bekleyebilir mi?
            </label>
            <select
              id="calm-wait"
              value={canWait24h}
              onChange={(e) => setCanWait24h(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-2xl bg-[#FBF7F0] px-3.5 text-sm text-[#1E2430]"
            >
              <option>Evet, 24 saat bekleyebilir</option>
              <option>Zor ama bekletebilirim</option>
              <option>Emin değilim</option>
              <option>Gerçekten acil bir durum var</option>
            </select>
          </div>
          <div>
            <label htmlFor="calm-safe" className="text-xs font-semibold text-[#566070]">
              Şu an güvende misin?
            </label>
            <select
              id="calm-safe"
              value={isSafe}
              onChange={(e) => setIsSafe(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-2xl bg-[#FBF7F0] px-3.5 text-sm text-[#1E2430]"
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
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#F06A52] px-5 text-sm font-semibold text-white hover:bg-[#DC5840] disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          En küçük güvenli adımı söyle
        </button>

        {error && <ErrorBanner message={error} onRetry={() => void submitReflection()} />}
        {loading && <LoadingPanel title="Sakin ve kısa bir öneri hazırlanıyor..." />}

        {aiResponse && (
          <div className="rounded-2xl bg-[#D8F0E1]/70 p-4 space-y-2 text-sm text-[#1E2430]">
            <p className="leading-relaxed">{aiResponse.groundingNote}</p>
            <p className="text-xs leading-relaxed text-[#2C3A33]">
              Neden bekleyelim: {aiResponse.pauseReason}
            </p>
            <p className="pt-1 font-bold text-[#1D6B45]">
              En küçük güvenli adım: {aiResponse.safestSmallStep}
            </p>
          </div>
        )}
      </section>

      {/* 4. Defer Impulse Decisions */}
      <section className="rounded-3xl bg-[#F3EDE2] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#1E2430]">
            Ani kararı yarına bırak
          </h2>
          <p className="mt-0.5 text-xs text-[#566070]">
            24 saatlik küçük bir fren koy. Yarın sakin kafayla tekrar bakarsın.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {IMPULSE_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => handleDefer(item)}
              className="flex min-h-[48px] items-center justify-between gap-2 rounded-2xl bg-white px-4 py-2.5 text-left text-sm font-medium text-[#1E2430] transition-colors hover:bg-[#FAF1B6]"
            >
              <span>{item}</span>
              <Clock className="h-4 w-4 shrink-0 text-[#F06A52]" aria-hidden="true" />
            </button>
          ))}
        </div>

        {deferredNotice && (
          <p className="text-xs font-semibold text-[#1D6B45]">{deferredNotice}</p>
        )}

        {deferredImpulses.length > 0 && (
          <div className="border-t border-[#1E2430]/10 pt-4">
            <p className="text-xs font-bold text-[#566070]">Ertelenen kararlar</p>
            <ul className="mt-2 divide-y divide-[#1E2430]/8">
              {deferredImpulses.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#1E2430]">{d.label}</p>
                    <p className="font-mono-num text-[11px] text-[#6B7380]">
                      Yarına bırakıldı: {d.deferredUntil}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Ertelenen kararı sil"
                    onClick={() => onDeleteImpulse(d.id)}
                    className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-xl text-[#7A828F] hover:bg-[#FCE2DA] hover:text-[#B84A2C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <LegalFooterNote compact />
    </div>
  );
}
