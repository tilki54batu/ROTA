import React, { useState } from 'react';
import { Download, Share2, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export function PWAInstallButton({
  variant = 'sidebar',
}: {
  variant?: 'sidebar' | 'icon' | 'card';
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 px-4 py-3 text-xs text-emerald-300">
          ROTA bu cihaza uygulama olarak kurulu.
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'icon' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          aria-label="Uygulamayı cihazına indir"
          title="Uygulamayı İndir"
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-orange-400 transition-colors hover:bg-orange-500/15"
        >
          <Download className="h-[19px] w-[19px]" aria-hidden="true" />
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-orange-500/35 bg-orange-500/12 px-3.5 text-xs font-semibold text-orange-200 transition-colors hover:bg-orange-500/20 whitespace-nowrap"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Uygulamayı İndir</span>
        </button>
      )}

      {variant === 'card' && (
        <section className="flex flex-col gap-3 rounded-2xl border border-orange-500/25 bg-gradient-to-r from-[#131836] to-[#1A1332] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-50">
                ROTA’yı telefonuna veya bilgisayarına indir
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                Tarayıcı çubuğu olmadan tam ekran, hızlı ve uygulama gibi kullan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleClick()}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-400 whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Ana Ekrana Ekle
          </button>
        </section>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ROTA kurulum rehberi"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-indigo-200/15 bg-[#0C1226] p-6 text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-slate-50">
                {isIOS ? 'iPhone / iPad’e nasıl kurulur?' : 'ROTA’yı cihazına kur'}
              </h3>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setShowGuide(false)}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-orange-400 mt-0.5">
                    01.
                  </span>
                  <span>
                    Uygulamayı <strong>Safari</strong> ile açtığından emin ol.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-orange-400 mt-0.5">
                    02.
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Alt bardaki <strong>Paylaş</strong>{' '}
                    <Share2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" /> simgesine
                    dokun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-orange-400 mt-0.5">
                    03.
                  </span>
                  <span>
                    Listeyi kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğine dokun ve sağ
                    üstten <strong>Ekle</strong> de.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-orange-400 mt-0.5">
                    01.
                  </span>
                  <span>
                    <strong>Android (Chrome):</strong> Sağ üstteki üç nokta menüsünden{' '}
                    <strong>Ana ekrana ekle / Uygulamayı yükle</strong> seçeneğine dokun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-orange-400 mt-0.5">
                    02.
                  </span>
                  <span>
                    <strong>Bilgisayar (Chrome / Edge):</strong> Adres çubuğunun sağındaki{' '}
                    <strong>Yükle</strong> simgesine tıkla.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-violet-300 mt-0.5">
                    03.
                  </span>
                  <span>
                    Not: Eğer uygulamayı önizleme çerçevesi içinde görüyorsan önce kendi sekmesinde
                    açman gerekir.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-orange-500 text-sm font-semibold text-white hover:bg-orange-400"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-[#1B160C]/95 px-3.5 py-2 text-xs font-medium text-amber-200 backdrop-blur-md lg:bottom-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
      <span>Çevrimdışı mod — önbellekteki veriler kullanılıyor.</span>
    </div>
  );
}
