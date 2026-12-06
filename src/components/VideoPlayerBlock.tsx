import React, { useState, useEffect, useRef } from 'react';
import {
  Server,
  Maximize2,
  Tv,
  ChevronLeft,
  ChevronRight,
  Download,
  Play
} from 'lucide-react';
import { ServerSource, AdSettings } from '../types';
import { SmartBannerAd } from './SmartBannerAd';

interface VideoPlayerBlockProps {
  title: string;
  posterUrl?: string;
  servers: ServerSource[];
  downloadUrl?: string;
  adSettings: AdSettings;
  prevEpisodeHref?: string;
  onPrevEpisode?: () => void;
  nextEpisodeHref?: string;
  onNextEpisode?: () => void;
  episodeResetKey: string;
}

const resolveStreamingUrl = (rawUrl: string): { url: string; isEmbed: boolean } => {
  if (!rawUrl) return { url: '', isEmbed: false };
  let trimmed = rawUrl.trim();

  const hrefMatch = trimmed.match(/<a\s+(?:[^>]*?\s+)?href=["']([^"']+)["']/i);
  if (hrefMatch && hrefMatch[1]) {
    trimmed = hrefMatch[1].trim();
  }

  const iframeSrcMatch = trimmed.match(/<iframe\s+(?:[^>]*?\s+)?src=["']([^"']+)["']/i);
  if (iframeSrcMatch && iframeSrcMatch[1]) {
    trimmed = iframeSrcMatch[1].trim();
  }

  if (trimmed.includes('cdnplus.') && !trimmed.includes('/embed-')) {
    trimmed = trimmed.replace(/cdnplus\.[a-z]+\/([a-zA-Z0-9]+)\.html/, 'cdnplus.org/embed-$1.html');
    return { url: trimmed, isEmbed: true };
  }

  if (trimmed.includes('vidspeed.org') && !trimmed.includes('/embed-')) {
    trimmed = trimmed.replace(/vidspeed\.org\/([a-zA-Z0-9]+)\.html/, 'vidspeed.org/embed-$1.html');
    return { url: trimmed, isEmbed: true };
  }

  if (trimmed.includes('anafast.org') && !trimmed.includes('/embed-')) {
    trimmed = trimmed.replace(/anafast\.org\/([a-zA-Z0-9]+)\.html/, 'anafast.org/embed-$1.html');
    return { url: trimmed, isEmbed: true };
  }

  if ((trimmed.includes('dood.') || trimmed.includes('ds2play') || trimmed.includes('doodstream')) && !trimmed.includes('/e/')) {
    trimmed = trimmed.replace(/\/(d|f)\//, '/e/');
    return { url: trimmed, isEmbed: true };
  }

  if (trimmed.includes('streamtape.com') && !trimmed.includes('/e/')) {
    trimmed = trimmed.replace('/v/', '/e/');
    return { url: trimmed, isEmbed: true };
  }

  if (trimmed.includes('vidmoly.me') && !trimmed.includes('/embed-')) {
    trimmed = trimmed.replace(/vidmoly\.me\/([a-zA-Z0-9]+)/, 'vidmoly.me/embed-$1.html');
    return { url: trimmed, isEmbed: true };
  }

  const isEmbedLikely =
    trimmed.includes('embed') ||
    trimmed.includes('/e/') ||
    trimmed.includes('youtube.com') ||
    trimmed.includes('youtu.be') ||
    trimmed.includes('vimeo.com') ||
    trimmed.includes('vidsrc') ||
    trimmed.includes('autoembed') ||
    trimmed.includes('ok.ru') ||
    trimmed.includes('videa.hu') ||
    trimmed.includes('megamax.me') ||
    trimmed.includes('share4max.com') ||
    trimmed.includes('sendvid.com') ||
    trimmed.endsWith('.html');

  return { url: trimmed, isEmbed: isEmbedLikely };
};

export const VideoPlayerBlock: React.FC<VideoPlayerBlockProps> = ({
  title,
  posterUrl,
  servers,
  downloadUrl,
  adSettings,
  prevEpisodeHref,
  onPrevEpisode,
  nextEpisodeHref,
  onNextEpisode,
  episodeResetKey
}) => {
  const [selectedServerIndex, setSelectedServerIndex] = useState<number>(0);
  const [hasStartedPlay, setHasStartedPlay] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isTheaterMode, setIsTheaterMode] = useState<boolean>(false);
  const videoContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedServerIndex(0);
    setHasStartedPlay(false);
    setIsLoading(false);
  }, [episodeResetKey]);

  const currentServer: ServerSource | undefined = servers[selectedServerIndex] || servers[0];
  const resolvedStream = currentServer ? resolveStreamingUrl(currentServer.url) : { url: '', isEmbed: false };
  const hasValidStreamUrl = Boolean(resolvedStream.url && resolvedStream.url.trim());

  useEffect(() => {
    if (!hasValidStreamUrl || !hasStartedPlay) {
      setIsLoading(false);
      return;
    }
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [selectedServerIndex, episodeResetKey, hasValidStreamUrl, hasStartedPlay]);

  const handleStartPlayback = () => {
    setIsLoading(true);
    setHasStartedPlay(true);
  };

  const handleServerSwitch = (index: number) => {
    setHasStartedPlay(true);
    setIsLoading(true);
    setSelectedServerIndex(index);
  };

  const toggleFullscreen = () => {
    if (!videoContainerRef.current) return;
    if (!document.fullscreenElement) {
      videoContainerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div className={`w-full ${isTheaterMode ? 'max-w-none' : ''}`}>
      <div className="mb-3 p-3.5 sm:p-4 rounded-2xl bg-[#141414] border border-[#262626] shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-[#262626]">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-2 h-2 rounded-full bg-white" />
            <span className="text-xs sm:text-sm font-bold text-neutral-200">سيرفرات المشاهدة:</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {prevEpisodeHref && onPrevEpisode && (
              <a
                href={prevEpisodeHref}
                onClick={(e) => {
                  e.preventDefault();
                  onPrevEpisode();
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1c1c1c] hover:bg-[#262626] border border-[#2f2f2f] text-neutral-200 hover:text-white text-xs font-bold transition-all"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>الحلقة السابقة</span>
              </a>
            )}

            {nextEpisodeHref && onNextEpisode && (
              <a
                href={nextEpisodeHref}
                onClick={(e) => {
                  e.preventDefault();
                  onNextEpisode();
                }}
                className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] text-xs font-black shadow-sm transition-all"
              >
                <span>الحلقة التالية</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setIsTheaterMode(!isTheaterMode)}
              className={`p-2 rounded-xl border transition-colors text-xs font-bold flex items-center gap-1 ${
                isTheaterMode
                  ? 'bg-white text-[#0d0d0d] border-white'
                  : 'bg-[#1c1c1c] border-[#2f2f2f] text-neutral-300 hover:text-white hover:bg-[#262626]'
              }`}
              title={isTheaterMode ? 'الوضع العادي' : 'وضع المسرح'}
            >
              <Tv className="w-4 h-4" />
              <span className="hidden md:inline">{isTheaterMode ? 'وضع عادي' : 'مسرح'}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-[#1c1c1c] border border-[#2f2f2f] text-neutral-300 hover:text-white hover:bg-[#262626] transition-colors"
              title="ملء الشاشة"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {servers.map((server, idx) => {
            const isActive = selectedServerIndex === idx;
            const serverNum = idx + 1;
            const label = `سيرفر ${serverNum}`;

            const activeClasses =
              idx === 0
                ? 'bg-white border-white text-[#0d0d0d] shadow-lg shadow-white/10 ring-1 ring-white/40 scale-[1.02]'
                : idx === 1
                  ? 'bg-neutral-200 border-neutral-100 text-[#0d0d0d] shadow-lg shadow-white/10 ring-1 ring-neutral-300/40 scale-[1.02]'
                  : 'bg-neutral-300 border-neutral-200 text-[#0d0d0d] shadow-lg scale-[1.02]';

            const inactiveClasses =
              'bg-[#1c1c1c] border-[#2f2f2f] text-neutral-200 hover:border-white/70 hover:bg-[#242424] hover:text-white';

            const dotClass = isActive
              ? 'bg-[#0d0d0d]'
              : idx === 0
                ? 'bg-white'
                : 'bg-neutral-400';

            return (
              <button
                key={server.id || idx}
                type="button"
                onClick={() => handleServerSwitch(idx)}
                title={label}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-[13px] font-extrabold transition-all duration-200 active:scale-95 ${
                  isActive ? activeClasses : inactiveClasses
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 transition-all ${dotClass}`} />
                <Server className="w-3.5 h-3.5 shrink-0 opacity-90" />
                <span>{label}</span>
              </button>
            );
          })}

          {downloadUrl && downloadUrl.trim() && (
            <a
              href={downloadUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-neutral-500/70 bg-[#1c1c1c] hover:bg-white text-neutral-200 hover:text-[#0d0d0d] text-xs font-bold transition-all shadow-sm active:scale-95"
              title="سيرفر تحميل مباشر"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل مباشر</span>
            </a>
          )}
        </div>
      </div>

      <div
        ref={videoContainerRef}
        className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-[#262626]"
      >
        {!hasStartedPlay && hasValidStreamUrl ? (
          <button
            type="button"
            onClick={handleStartPlayback}
            className="group relative w-full h-full flex flex-col items-center justify-center text-center overflow-hidden bg-[#0a0a0a] cursor-pointer focus:outline-none"
            aria-label={`تشغيل ${title}`}
          >
            {posterUrl && (
              <img
                src={posterUrl}
                alt={title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-[center_20%] opacity-40 scale-105 group-hover:scale-110 transition-transform duration-700"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/40" />

            <div className="relative z-10 flex flex-col items-center gap-3 px-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white text-[#0d0d0d] flex items-center justify-center shadow-2xl ring-4 ring-white/25 group-hover:scale-110 group-active:scale-95 transition-all duration-200">
                <Play className="w-7 h-7 sm:w-9 sm:h-9 fill-current ml-0.5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-black text-white drop-shadow">
                  اضغط لبدء المشاهدة الآن (1080p FHD)
                </p>
                <p className="text-[11px] sm:text-xs text-neutral-300 font-medium">
                  سيرفر {selectedServerIndex + 1} · جودة عالية 1080p FHD · بث مباشر سريع
                </p>
              </div>
            </div>
          </button>
        ) : (
          <>
            {isLoading && hasValidStreamUrl && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-none">
                <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin mb-3" />
                <span className="text-sm text-neutral-200 font-medium">جاري تحميل البث...</span>
              </div>
            )}

            {currentServer && hasValidStreamUrl ? (
              resolvedStream.isEmbed || currentServer.type === 'embed' ? (
                <iframe
                  key={resolvedStream.url}
                  src={resolvedStream.url}
                  title={title}
                  loading="eager"
                  className="w-full h-full border-0 bg-black"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  allowFullScreen
                  onLoad={() => setIsLoading(false)}
                />
              ) : (
                <video
                  key={resolvedStream.url}
                  src={resolvedStream.url}
                  controls
                  autoPlay
                  playsInline
                  onLoadedData={() => setIsLoading(false)}
                  className="w-full h-full object-contain bg-black"
                >
                  متصفحك لا يدعم تشغيل هذا الفيديو مباشرة.
                </video>
              )
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-neutral-400 p-8 text-center">
                <Server className="w-12 h-12 text-white mb-2" />
                <p className="text-sm font-semibold">لا يتوفر سيرفر مشاهدة حالياً لهذا الأنمي.</p>
              </div>
            )}
          </>
        )}
      </div>

      {adSettings?.isEnabled && adSettings?.playerBannerHtml?.trim() && (
        <div className="mt-3">
          <SmartBannerAd
            variant="player"
            titleHint={title}
            customHtml={adSettings.playerBannerHtml}
            isCustomEnabled={adSettings.isEnabled}
          />
        </div>
      )}
    </div>
  );
};
