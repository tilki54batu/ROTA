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
        <div className="rounded-2xl bg-[#D8F0E1] px-4 py-3 text-xs font-medium text-[#1D6B45]">
          ROTA bu cihaza uygulama olarak kurulu.
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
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
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#1E2430] transition-colors hover:bg-[#F3EDE2]"
        >
          <Download className="h-[19px] w-[19px]" aria-hidden="true" />
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#FAF1B6] px-3.5 text-xs font-semibold text-[#1E2430] transition-colors hover:bg-[#F3E68F] whitespace-nowrap"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Uygulamayı İndir</span>
        </button>
      )}

      {variant === 'card' && (
        <section className="flex flex-col gap-3 rounded-3xl bg-[#FAF1B6] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[#1E2430]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-[#1E2430]">
                ROTA’yı telefonuna veya bilgisayarına indir
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#434954]">
                Ana ekrandan tek dokunuşla aç, tam ekran ve hızlı kullan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleClick()}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1E2430] px-5 text-sm font-semibold text-[#FBF7F0] transition-colors hover:bg-[#313A4D] whitespace-nowrap"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1E2430]/45 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#FBF7F0] p-6 text-[#1E2430]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold">
                {isIOS ? 'iPhone / iPad’e kurulum' : 'Cihazına kurulum'}
              </h3>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setShowGuide(false)}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-[#566070] hover:bg-[#F3EDE2]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#38404F]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#F06A52] mt-0.5">01.</span>
                  <span>Uygulamayı <strong>Safari</strong> ile açtığından emin ol.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#F06A52] mt-0.5">02.</span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Alt bardaki <strong>Paylaş</strong>{' '}
                    <Share2 className="h-3.5 w-3.5 text-[#235D8F]" aria-hidden="true" /> simgesine dokun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#F06A52] mt-0.5">03.</span>
                  <span><strong>Ana Ekrana Ekle</strong> seçeneğine dokun ve onayla.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#38404F]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#F06A52] mt-0.5">01.</span>
                  <span>
                    <strong>Android (Chrome):</strong> Sağ üst menüden{' '}
                    <strong>Ana ekrana ekle / Uygulamayı yükle</strong> de.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-semibold text-[#F06A52] mt-0.5">02.</span>
                  <span>
                    <strong>Bilgisayar (Chrome / Edge):</strong> Adres çubuğunun sağındaki{' '}
                    <strong>Yükle</strong> simgesine tıkla.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[46px] w-full rounded-xl bg-[#1E2430] text-sm font-semibold text-[#FBF7F0] hover:bg-[#313A4D]"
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
      className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#1E2430] px-3.5 py-2 text-xs font-medium text-[#FAF1B6] lg:bottom-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Çevrimdışı mod — kayıtlı verilerin açık.</span>
    </div>
  );
}
