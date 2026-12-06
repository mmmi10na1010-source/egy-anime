import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Star,
  Tv,
  Eye,
  Download,
  Share2,
  Check,
  Plus,
  ChevronLeft,
  Home,
  ArrowRight,
  Film,
  Layers
} from 'lucide-react';
import { MediaItem, AdSettings, CATEGORIES_ORDERED, Episode, Season } from '../types';
import { normalizeImageUrl, getLatestEpisodeNumber } from '../utils/imageHelper';
import { getHomeUrl, getMediaUrl, getEpisodeUrl } from '../utils/routes';
import { VideoPlayerBlock } from './VideoPlayerBlock';
import { MediaCard } from './MediaCard';
import { SmartBannerAd } from './SmartBannerAd';

interface MediaPageProps {
  item: MediaItem;
  allItems: MediaItem[];
  mode: 'details' | 'episode';
  epParam?: string;
  autoplay?: boolean;
  adSettings: AdSettings;
  isSavedInList: boolean;
  isItemSaved?: (id: string) => boolean;
  onToggleList: (id: string) => void;
  onNavigateHome: (tab?: string) => void;
  onNavigateToMedia: (item: MediaItem, autoplay?: boolean) => void;
  onNavigateToEpisode: (item: MediaItem, episodeNumber: number | string) => void;
  onRecordView: (mediaId: string) => void;
}

export const MediaPage: React.FC<MediaPageProps> = ({
  item,
  allItems,
  mode,
  epParam,
  autoplay,
  adSettings,
  isSavedInList,
  isItemSaved,
  onToggleList,
  onNavigateHome,
  onNavigateToMedia,
  onNavigateToEpisode,
  onRecordView
}) => {
  const isSeries = item.type === 'series' && (item.seasons?.length ?? 0) > 0;
  const playerSectionRef = useRef<HTMLDivElement>(null);
  const lastRecordedKeyRef = useRef<string>('');
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [isPortraitBackdrop, setIsPortraitBackdrop] = useState<boolean>(false);
  const [episodeFilter, setEpisodeFilter] = useState<string>('');

  const resolveSeasonAndEpisode = (): { season?: Season; episode?: Episode } => {
    if (!isSeries || !item.seasons || item.seasons.length === 0) {
      return {};
    }
    if (epParam) {
      const targetNum = Number(epParam);
      for (const s of item.seasons) {
        const matched = s.episodes?.find(
          e => e.episodeNumber === targetNum || String(e.id) === String(epParam)
        );
        if (matched) return { season: s, episode: matched };
      }
    }
    const firstSeason = item.seasons[0];
    return {
      season: firstSeason,
      episode: firstSeason?.episodes?.[0]
    };
  };

  const { season: resolvedSeason, episode: resolvedEpisode } = resolveSeasonAndEpisode();
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>(
    resolvedSeason?.id || item.seasons?.[0]?.id || ''
  );

  useEffect(() => {
    if (resolvedSeason?.id) {
      setSelectedSeasonId(resolvedSeason.id);
    } else if (item.seasons?.[0]?.id) {
      setSelectedSeasonId(item.seasons[0].id);
    }
  }, [item.id, resolvedSeason?.id]);

  const activeSeason =
    item.seasons?.find(s => s.id === selectedSeasonId) || resolvedSeason || item.seasons?.[0];

  const isEpisodeView = isSeries && mode === 'episode' && Boolean(resolvedEpisode);
  const latestEpisodeNum = getLatestEpisodeNumber(item);
  const isOngoing =
    item.type === 'series' &&
    (item.status === 'ongoing' || (!item.status && item.categoryId === 'anime_seasonal'));

  useEffect(() => {
    const isPlayablePage = item.type === 'movie' || isEpisodeView;
    if (!isPlayablePage) return;
    const key = `${item.id}:${resolvedEpisode?.id || 'movie'}`;
    if (lastRecordedKeyRef.current !== key) {
      lastRecordedKeyRef.current = key;
      onRecordView(item.id);
    }
  }, [item.id, item.type, isEpisodeView, resolvedEpisode?.id, onRecordView]);

  useEffect(() => {
    if (autoplay && item.type === 'movie' && playerSectionRef.current) {
      setTimeout(() => {
        playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [autoplay, item.id, item.type]);

  const categoryInfo = CATEGORIES_ORDERED.find(c => c.id === item.categoryId);
  const categoryLabel = categoryInfo?.titleAr || 'أنمي مترجم';
  const categoryTabMap: Record<string, string> = {
    anime_seasonal: 'seasonal',
    anime_action: 'action',
    anime_fantasy: 'fantasy',
    anime_drama: 'drama',
    anime_movies: 'movies'
  };
  const categoryTab = categoryTabMap[item.categoryId] || 'home';

  const resolvedMediaImg = normalizeImageUrl(item.backdropUrl || item.posterUrl);
  const resolvedPosterImg = normalizeImageUrl(item.posterUrl || item.backdropUrl);

  useEffect(() => {
    setIsPortraitBackdrop(false);
    setEpisodeFilter('');
  }, [item.id, resolvedMediaImg]);

  const sortedEpisodesInSeason = (resolvedSeason || activeSeason)?.episodes
    ? [...(resolvedSeason || activeSeason)!.episodes].sort(
        (a, b) => (a.episodeNumber || 0) - (b.episodeNumber || 0)
      )
    : [];

  const currentEpIndex = resolvedEpisode
    ? sortedEpisodesInSeason.findIndex(e => e.id === resolvedEpisode.id)
    : -1;
  const prevEpisode = currentEpIndex > 0 ? sortedEpisodesInSeason[currentEpIndex - 1] : undefined;
  const nextEpisode =
    currentEpIndex >= 0 && currentEpIndex < sortedEpisodesInSeason.length - 1
      ? sortedEpisodesInSeason[currentEpIndex + 1]
      : undefined;

  const sharePath =
    isEpisodeView && resolvedEpisode
      ? getEpisodeUrl(item.id, resolvedEpisode.episodeNumber)
      : getMediaUrl(item.id);
  const fullShareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${sharePath}` : sharePath;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(fullShareUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setCopiedUrl(false);
    }
  };

  const relatedItems = allItems
    .filter(other => other.id !== item.id && other.categoryId === item.categoryId)
    .slice(0, 6);

  const activeDownloadUrl = isEpisodeView
    ? resolvedEpisode?.downloadUrl || item.downloadUrl || ''
    : (item.downloadUrl && item.downloadUrl.trim()) ||
      activeSeason?.episodes?.find(ep => ep.downloadUrl)?.downloadUrl ||
      '';

  return (
    <article className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-8 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#262626]">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-400">
          <a
            href={getHomeUrl('home')}
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome('home');
            }}
            className="flex items-center gap-1 hover:text-white transition-colors"
          >
            <Home className="w-3.5 h-3.5 text-white" />
            <span>الرئيسية</span>
          </a>
          <ChevronLeft className="w-3.5 h-3.5 text-neutral-600" />
          <a
            href={getHomeUrl(categoryTab)}
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome(categoryTab);
            }}
            className="hover:text-white transition-colors"
          >
            {categoryLabel}
          </a>
          <ChevronLeft className="w-3.5 h-3.5 text-neutral-600" />
          {isEpisodeView ? (
            <>
              <a
                href={getMediaUrl(item.id)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateToMedia(item);
                }}
                className="hover:text-white transition-colors font-semibold text-neutral-200"
              >
                {item.title}
              </a>
              <ChevronLeft className="w-3.5 h-3.5 text-neutral-600" />
              <span className="text-white font-bold">
                الحلقة {resolvedEpisode?.episodeNumber}
              </span>
            </>
          ) : (
            <span className="text-white font-bold">{item.title}</span>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {isEpisodeView && (
            <a
              href={getMediaUrl(item.id)}
              onClick={(e) => {
                e.preventDefault();
                onNavigateToMedia(item);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#161616] hover:bg-[#222222] border border-[#262626] text-neutral-200 hover:text-white text-xs font-semibold transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-white" />
              <span>صفحة الأنمي وكل الحلقات</span>
            </a>
          )}

          <a
            href={getHomeUrl('home')}
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome('home');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#161616] hover:bg-[#222222] border border-[#262626] text-neutral-300 hover:text-white text-xs font-semibold transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للرئيسية</span>
          </a>
        </div>
      </div>

      {isEpisodeView && resolvedEpisode ? (
        <section className="space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl bg-[#141414] border border-[#262626] shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-md bg-white text-[#0d0d0d] font-black">
                    أنمي مترجم
                  </span>
                  {isOngoing && (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-md bg-emerald-500 text-[#052e16] font-black border border-emerald-300/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#052e16] animate-pulse" />
                      <span>مستمر</span>
                    </span>
                  )}
                  {resolvedSeason && (
                    <span className="text-xs px-2.5 py-0.5 rounded-md bg-[#1c1c1c] border border-[#2f2f2f] text-neutral-200 font-semibold">
                      {resolvedSeason.title}
                    </span>
                  )}
                  <span className="text-xs px-2.5 py-0.5 rounded-md bg-[#1c1c1c] border border-white/40 text-white font-black font-mono">
                    الحلقة {resolvedEpisode.episodeNumber}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-white leading-snug">
                  مشاهدة أنمي {item.title} الحلقة {resolvedEpisode.episodeNumber} مترجمة HD
                </h1>

                {item.originalTitle && (
                  <p className="text-xs sm:text-sm text-neutral-400 font-mono" dir="ltr">
                    {item.originalTitle} — Episode {resolvedEpisode.episodeNumber}
                  </p>
                )}

                {resolvedEpisode.title && (
                  <p className="text-xs sm:text-sm text-neutral-400">
                    {resolvedEpisode.title} · جودة 1080p FHD · {(item.views || 0).toLocaleString('ar-EG')} مشاهدة
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1c1c1c] hover:bg-[#262626] border border-[#2f2f2f] text-neutral-200 hover:text-white text-xs font-bold transition-all"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-4 h-4 text-white" />
                      <span className="text-white">تم نسخ رابط الحلقة</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-neutral-300" />
                      <span>مشاركة رابط الحلقة</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleList(item.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                    isSavedInList
                      ? 'bg-white/15 border-white text-white'
                      : 'bg-[#1c1c1c] border-[#2f2f2f] text-neutral-200 hover:bg-[#262626]'
                  }`}
                >
                  {isSavedInList ? <Check className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4" />}
                  <span>{isSavedInList ? 'في قائمتي' : 'حفظ لقائمتي'}</span>
                </button>
              </div>
            </div>
          </div>

          <div ref={playerSectionRef}>
            <VideoPlayerBlock
              title={`مشاهدة أنمي ${item.title} الحلقة ${resolvedEpisode.episodeNumber}`}
              posterUrl={resolvedMediaImg || resolvedPosterImg}
              servers={resolvedEpisode.servers || []}
              downloadUrl={activeDownloadUrl}
              adSettings={adSettings}
              prevEpisodeHref={
                prevEpisode ? getEpisodeUrl(item.id, prevEpisode.episodeNumber) : undefined
              }
              onPrevEpisode={
                prevEpisode ? () => onNavigateToEpisode(item, prevEpisode.episodeNumber) : undefined
              }
              nextEpisodeHref={
                nextEpisode ? getEpisodeUrl(item.id, nextEpisode.episodeNumber) : undefined
              }
              onNextEpisode={
                nextEpisode ? () => onNavigateToEpisode(item, nextEpisode.episodeNumber) : undefined
              }
              episodeResetKey={`${item.id}-${resolvedEpisode.id}`}
            />

            {nextEpisode && (
              <div className="mt-4 p-4 rounded-2xl bg-[#141414] border border-[#2f2f2f] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
                <div className="space-y-0.5 text-center sm:text-right">
                  <p className="text-[11px] font-bold text-neutral-400">متابعة المشاهدة بدون تقطيع</p>
                  <p className="text-sm font-black text-white">
                    الحلقة التالية جاهزة: {item.title} — الحلقة {nextEpisode.episodeNumber}
                  </p>
                </div>

                <a
                  href={getEpisodeUrl(item.id, nextEpisode.episodeNumber)}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateToEpisode(item, nextEpisode.episodeNumber);
                  }}
                  className="shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] text-xs sm:text-sm font-black shadow-md transition-all active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>تشغيل الحلقة {nextEpisode.episodeNumber} الآن</span>
                </a>
              </div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-[#141414] border border-[#262626] flex flex-col sm:flex-row gap-5 items-start">
            <a
              href={getMediaUrl(item.id)}
              onClick={(e) => {
                e.preventDefault();
                onNavigateToMedia(item);
              }}
              className="shrink-0 w-24 sm:w-28 aspect-[2/3] rounded-xl overflow-hidden border border-[#2f2f2f] shadow-md bg-[#161616]"
            >
              {resolvedPosterImg && (
                <img
                  src={resolvedPosterImg}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-[center_15%]"
                />
              )}
            </a>

            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                {typeof item.rating === 'number' && (
                  <span className="flex items-center gap-1 text-white font-bold">
                    <Star className="w-3.5 h-3.5 fill-white text-white" />
                    <span>{item.rating.toFixed(1)}</span>
                  </span>
                )}
                <span>·</span>
                <span className="text-white font-semibold">{item.releaseYear}</span>
                {item.genres?.map(g => (
                  <span key={g} className="px-2 py-0.5 rounded bg-[#1c1c1c] border border-[#262626] text-neutral-300">
                    {g}
                  </span>
                ))}
              </div>

              <h2 className="text-sm font-bold text-white">قصة الأنمي والحلقة</h2>
              <p className="text-sm text-neutral-300 leading-relaxed">
                {resolvedEpisode.description || item.synopsis}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          <div className="relative rounded-2xl overflow-hidden bg-[#141414] border border-[#262626] shadow-2xl">
            <div className="relative w-full h-48 sm:h-72 md:h-80 lg:h-[360px] bg-[#0d0d0d] overflow-hidden">
              {resolvedMediaImg && (
                <img
                  src={resolvedMediaImg}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setIsPortraitBackdrop(img.naturalHeight > img.naturalWidth);
                  }}
                  className={`w-full h-full object-cover object-[center_20%] transition-all duration-300 ${
                    isPortraitBackdrop
                      ? 'scale-110 blur-xl opacity-45'
                      : 'brightness-[0.82] contrast-[1.04]'
                  }`}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/65 to-black/15" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#141414]/90 via-[#141414]/35 to-transparent" />
            </div>

            <div className="relative z-10 px-4 sm:px-8 pb-6 sm:pb-8 -mt-14 sm:-mt-28 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
              <div className="w-28 sm:w-44 aspect-[2/3] rounded-2xl overflow-hidden border-2 border-[#2f2f2f] shadow-2xl bg-[#161616] shrink-0">
                {resolvedPosterImg ? (
                  <img
                    src={resolvedPosterImg}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[center_15%]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-neutral-500">
                    <Film className="w-8 h-8" />
                  </div>
                )}
              </div>

              <div className="flex-1 pt-1 sm:pt-12 space-y-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-md bg-white text-[#0d0d0d] font-black">
                    {item.type === 'movie' ? 'فيلم أنمي' : 'مسلسل أنمي'}
                  </span>
                  {isOngoing && (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-md bg-emerald-500 text-[#052e16] font-black border border-emerald-300/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#052e16] animate-pulse" />
                      <span>مستمر</span>
                    </span>
                  )}
                  {isSeries && latestEpisodeNum !== null && (
                    <div className="flex items-center shadow-md rounded-md overflow-hidden border border-white/40">
                      <span className="bg-[#1c1c1c] text-white text-xs font-black px-2 py-0.5">
                        الحلقة
                      </span>
                      <span className="bg-white text-[#0d0d0d] text-xs font-black font-mono px-2 py-0.5">
                        {latestEpisodeNum}
                      </span>
                    </div>
                  )}
                  {item.isEgyAnimeExclusive && (
                    <span className="text-xs px-2.5 py-0.5 rounded-md bg-[#1f1f1f] border border-white/40 text-white font-bold">
                      حصري على EgyAnime
                    </span>
                  )}
                </div>

                <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-white leading-snug">
                  {item.type === 'movie'
                    ? `مشاهدة فيلم الأنمي ${item.title} (${item.releaseYear}) مترجم HD`
                    : `مشاهدة أنمي ${item.title} (${item.releaseYear}) كامل مترجم`}
                </h1>

                {item.originalTitle && (
                  <p className="text-xs sm:text-sm text-neutral-400 font-mono" dir="ltr">
                    {item.originalTitle}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-neutral-300 font-medium">
                  {typeof item.rating === 'number' && (
                    <>
                      <span className="flex items-center gap-1 text-white font-bold">
                        <Star className="w-4 h-4 fill-white text-white" />
                        <span className="tabular-nums">{item.rating.toFixed(1)} / 10</span>
                      </span>
                      <span className="text-neutral-600">·</span>
                    </>
                  )}
                  <span className="tabular-nums text-white font-semibold">{item.releaseYear}</span>
                  {item.ageRating && (
                    <>
                      <span className="text-neutral-600">·</span>
                      <span className="px-2 py-0.5 rounded bg-[#1f1f1f] text-neutral-200 border border-[#2f2f2f] text-xs">
                        {item.ageRating}
                      </span>
                    </>
                  )}
                  {item.duration && (
                    <>
                      <span className="text-neutral-600">·</span>
                      <span>{item.duration}</span>
                    </>
                  )}
                  <span className="text-neutral-600">·</span>
                  <span className="flex items-center gap-1 text-neutral-200 font-medium">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{(item.views || 0).toLocaleString('ar-EG')} مشاهدة</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(item.genres || []).map(g => (
                    <span
                      key={g}
                      className="text-xs px-3 py-1 rounded-lg bg-[#1c1c1c] border border-[#2a2a2a] text-neutral-200"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <p className="text-sm md:text-base text-neutral-300 leading-relaxed max-w-3xl">
                  {item.synopsis}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {item.type === 'movie' ? (
                    <button
                      type="button"
                      onClick={() =>
                        playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] font-black text-sm shadow-md transition-all active:scale-95"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                      <span>مشاهدة الفيلم الآن</span>
                    </button>
                  ) : (
                    latestEpisodeNum !== null && (
                      <a
                        href={getEpisodeUrl(item.id, latestEpisodeNum)}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigateToEpisode(item, latestEpisodeNum);
                        }}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] font-black text-sm shadow-md transition-all active:scale-95"
                      >
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                        <span>مشاهدة الحلقة {latestEpisodeNum} الآن</span>
                      </a>
                    )
                  )}

                  {activeDownloadUrl && item.type === 'movie' && (
                    <a
                      href={activeDownloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1c1c1c] hover:bg-white border border-[#2f2f2f] text-neutral-200 hover:text-[#0d0d0d] font-bold text-xs sm:text-sm shadow-md transition-all"
                    >
                      <Download className="w-4 h-4" />
                      <span>تحميل مباشر</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleList(item.id)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all ${
                      isSavedInList
                        ? 'bg-white/15 border-white text-white'
                        : 'bg-[#1c1c1c] border-[#2f2f2f] text-neutral-200 hover:bg-[#262626]'
                    }`}
                  >
                    {isSavedInList ? <Check className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4" />}
                    <span>{isSavedInList ? 'في قائمتي' : 'إضافة لقائمتي'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1c1c1c] hover:bg-[#262626] border border-[#2f2f2f] text-neutral-200 text-xs sm:text-sm font-bold transition-all"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-4 h-4 text-white" />
                        <span className="text-white">تم نسخ الرابط</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 text-neutral-300" />
                        <span>مشاركة الرابط</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {item.type === 'movie' && (
            <div ref={playerSectionRef} id="movie-player-section" className="space-y-3 pt-2">
              <div className="flex items-center gap-2">
                <Play className="w-4 h-4 text-white fill-current" />
                <h2 className="text-lg sm:text-xl font-black text-white">
                  مشغل فيلم {item.title} مباشرة أون لاين
                </h2>
              </div>

              <VideoPlayerBlock
                title={`مشاهدة فيلم ${item.title}`}
                posterUrl={resolvedMediaImg || resolvedPosterImg}
                servers={item.servers || []}
                downloadUrl={item.downloadUrl}
                adSettings={adSettings}
                episodeResetKey={item.id}
              />
            </div>
          )}
        </section>
      )}

      {adSettings.isEnabled &&
        adSettings.episodesBannerHtml?.trim() &&
        (!(item.type === 'movie' || isEpisodeView) ||
          adSettings.episodesBannerHtml.trim() !== (adSettings.playerBannerHtml || '').trim()) && (
        <SmartBannerAd
          variant="episodes"
          titleHint={item.title}
          customHtml={adSettings.episodesBannerHtml}
          isCustomEnabled={adSettings.isEnabled}
        />
      )}

      {isSeries && activeSeason && (
        <section className="p-5 sm:p-6 rounded-2xl bg-[#141414] border border-[#262626] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Tv className="w-5 h-5 text-white" />
              <h2 className="text-lg sm:text-xl font-black text-white">
                {isEpisodeView ? `جميع حلقات أنمي ${item.title}` : `حلقات أنمي ${item.title}`}
              </h2>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#1c1c1c] text-white border border-[#2f2f2f]">
                {activeSeason.episodes.length} حلقة
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activeSeason.episodes.length > 20 && (
                <input
                  type="number"
                  min={1}
                  value={episodeFilter}
                  onChange={(e) => setEpisodeFilter(e.target.value)}
                  placeholder="ابحث برقم الحلقة..."
                  className="w-36 bg-[#1a1a1a] border border-[#2f2f2f] focus:border-white rounded-xl px-3 py-1.5 text-xs text-white placeholder-neutral-500 outline-none"
                />
              )}

              {item.seasons && item.seasons.length > 1 && (
                <select
                  value={selectedSeasonId}
                  onChange={(e) => setSelectedSeasonId(e.target.value)}
                  className="bg-[#1a1a1a] border border-[#2f2f2f] text-white text-xs font-bold rounded-xl px-3.5 py-2 focus:outline-none"
                >
                  {item.seasons.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.episodes?.length || 0} حلقة)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {activeSeason.episodes
              .slice()
              .sort((a, b) => (a.episodeNumber || 0) - (b.episodeNumber || 0))
              .filter(ep => !episodeFilter.trim() || String(ep.episodeNumber).includes(episodeFilter.trim()))
              .map(ep => {
                const epHref = getEpisodeUrl(item.id, ep.episodeNumber);
                const isActiveEp = isEpisodeView && resolvedEpisode?.id === ep.id;

                return (
                  <a
                    key={ep.id}
                    href={epHref}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateToEpisode(item, ep.episodeNumber);
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 group ${
                      isActiveEp
                        ? 'bg-white border-white text-[#0d0d0d] shadow-lg scale-[1.03]'
                        : 'bg-[#1a1a1a] hover:bg-white border-[#2a2a2a] hover:border-white text-neutral-200 hover:text-[#0d0d0d]'
                    }`}
                    title={`مشاهدة أنمي ${item.title} الحلقة ${ep.episodeNumber} مترجمة HD كاملة`}
                  >
                    <span className="text-[11px] opacity-80 font-medium">الحلقة</span>
                    <span className="text-xl font-black font-mono leading-tight mt-0.5">
                      {ep.episodeNumber}
                    </span>
                    <span
                      className={`mt-1.5 text-[10px] px-2 py-0.5 rounded flex items-center gap-1 ${
                        isActiveEp
                          ? 'bg-[#0d0d0d] text-white'
                          : 'bg-black/30 text-neutral-300 group-hover:bg-[#0d0d0d] group-hover:text-white'
                      }`}
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>{isActiveEp ? 'قيد التشغيل' : 'مشاهدة'}</span>
                    </span>
                  </a>
                );
              })}
          </div>
        </section>
      )}

      {relatedItems.length > 0 && (
        <section className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-black text-white">أعمال أنمي مشابهة قد تعجبك</h2>
            <a
              href={getHomeUrl(categoryTab)}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome(categoryTab);
              }}
              className="text-xs text-neutral-300 hover:text-white font-semibold transition-colors"
            >
              عرض المزيد في {categoryLabel}
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {relatedItems.map(rel => (
              <MediaCard
                key={rel.id}
                item={rel}
                onPlay={(target) => onNavigateToMedia(target, true)}
                onOpenDetails={(target) => onNavigateToMedia(target, false)}
                isSavedInList={isItemSaved ? isItemSaved(rel.id) : false}
                onToggleList={onToggleList}
              />
            ))}
          </div>
        </section>
      )}
    </article>
  );
};
