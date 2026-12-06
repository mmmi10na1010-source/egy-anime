import React, { useState } from 'react';
import { Play, Info, Star, Eye } from 'lucide-react';
import { MediaItem } from '../types';
import { normalizeImageUrl, getLatestEpisodeNumber } from '../utils/imageHelper';
import { getMediaUrl } from '../utils/routes';

interface MediaCardProps {
  item: MediaItem;
  onPlay: (item: MediaItem) => void;
  onOpenDetails: (item: MediaItem) => void;
  isSavedInList?: boolean;
  onToggleList?: (id: string) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  onPlay,
  onOpenDetails
}) => {
  const [imgError, setImgError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const latestEpisodeNum = getLatestEpisodeNumber(item);
  const resolvedImage = normalizeImageUrl(item.posterUrl || item.backdropUrl);
  const isOngoing =
    item.type === 'series' &&
    (item.status === 'ongoing' || (!item.status && item.categoryId === 'anime_seasonal'));

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col rounded-2xl overflow-hidden bg-[#141414] border border-[#262626] hover:border-white/75 transition-all duration-300 hover:shadow-[0_8px_24px_rgba(255,255,255,0.08)] hover:-translate-y-1"
    >
      <a
        href={getMediaUrl(item.id)}
        onClick={(e) => {
          e.preventDefault();
          onOpenDetails(item);
        }}
        className="relative aspect-[2/3] w-full overflow-hidden cursor-pointer bg-gradient-to-b from-[#1a1a1a] to-[#0d0d0d] block"
        title={`مشاهدة ${item.title} مترجم`}
      >
        {!imgError && resolvedImage ? (
          <img
            src={resolvedImage}
            alt={item.title}
            onError={() => setImgError(true)}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-[center_15%] transform group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#161616] to-[#0d0d0d] text-center">
            <span className="text-base font-bold text-white mb-1 leading-snug">{item.title}</span>
            <span className="text-xs text-neutral-400 font-medium">{item.genres?.[0] || 'أنمي'}</span>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0d0d0d]/85 via-[#0d0d0d]/35 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#141414] via-[#141414]/80 to-transparent pointer-events-none group-hover:opacity-90 transition-opacity" />

        <div className="absolute top-2 inset-x-2 flex items-start justify-between gap-1.5 z-10 pointer-events-none">
          {item.type === 'movie' ? (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-white text-[#0d0d0d] shadow-sm uppercase tracking-wider">
              فيلم أنمي
            </span>
          ) : isOngoing ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-500 text-[#052e16] shadow-md border border-emerald-300/60">
              <span className="w-1.5 h-1.5 rounded-full bg-[#052e16] animate-pulse" />
              <span>مستمر</span>
            </span>
          ) : (
            <span />
          )}

          {item.type === 'series' && latestEpisodeNum !== null && (
            <div className="flex items-center shadow-md rounded-md overflow-hidden border border-white/40 animate-in fade-in zoom-in-95">
              <span className="bg-[#161616] text-white text-[11px] font-black px-2 py-0.5 tracking-tight">
                الحلقة
              </span>
              <span className="bg-white text-[#0d0d0d] text-[11px] font-black font-mono px-2 py-0.5">
                {latestEpisodeNum}
              </span>
            </div>
          )}
        </div>

        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div
            className={`w-12 h-12 rounded-full bg-white text-[#0d0d0d] flex items-center justify-center shadow-lg transform transition-all duration-300 ${
              isHovered ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
          >
            <Play className="w-6 h-6 fill-current ml-0.5" />
          </div>
        </div>

        <div
          className={`absolute bottom-2.5 inset-x-2.5 z-20 flex items-center gap-2 transition-all duration-300 ${
            isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPlay(item);
            }}
            className="flex-1 py-1.5 px-3 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] text-xs font-black flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
            title="مشاهدة الآن"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>مشاهدة</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenDetails(item);
            }}
            className="w-8 h-8 rounded-xl bg-black/80 backdrop-blur-sm border border-[#262626] text-neutral-300 hover:border-white hover:text-white flex items-center justify-center transition-all active:scale-90 shadow-md shrink-0"
            title="تفاصيل الحلقات"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </a>

      <div className="p-3 flex flex-col justify-between flex-1 bg-[#141414]">
        <div>
          <h3 className="text-xs sm:text-sm font-black line-clamp-1">
            <a
              href={getMediaUrl(item.id)}
              onClick={(e) => {
                e.preventDefault();
                onOpenDetails(item);
              }}
              className="text-white hover:text-neutral-300 transition-colors cursor-pointer"
              title={item.title}
            >
              {item.title}
            </a>
          </h3>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-400 mt-1 font-medium">
            {typeof item.rating === 'number' && (
              <>
                <span className="flex items-center gap-0.5 text-white font-bold">
                  <Star className="w-3 h-3 fill-white text-white" />
                  <span className="tabular-nums">{item.rating.toFixed(1)}</span>
                </span>
                <span>·</span>
              </>
            )}
            <span className="tabular-nums text-neutral-300 font-semibold">{item.releaseYear}</span>
            {item.ageRating && (
              <>
                <span>·</span>
                <span className="text-[10px] px-1 py-0.2 rounded bg-[#1f1f1f] text-neutral-300 font-bold border border-[#262626]">
                  {item.ageRating}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-400 pt-1.5 border-t border-[#262626]">
          <span className="truncate text-neutral-200 font-semibold">
            {item.genres?.[0] || 'أنمي مترجم'}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-neutral-400 shrink-0 tabular-nums font-mono">
            <Eye className="w-3 h-3 text-neutral-500" />
            <span>{(item.views || 0).toLocaleString('ar-EG')}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
