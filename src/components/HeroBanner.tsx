import React from 'react';
import { Play, Plus, Check, Info, Star } from 'lucide-react';
import { MediaItem } from '../types';
import { normalizeImageUrl, getLatestEpisodeNumber } from '../utils/imageHelper';
import { getMediaUrl, getEpisodeUrl } from '../utils/routes';

interface HeroBannerProps {
  item: MediaItem;
  onPlay: (item: MediaItem) => void;
  onMoreInfo: (item: MediaItem) => void;
  isSavedInList: boolean;
  onToggleList: (id: string) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  item,
  onPlay,
  onMoreInfo,
  isSavedInList,
  onToggleList
}) => {
  const [isPortraitBackdrop, setIsPortraitBackdrop] = React.useState(false);
  const heroImage = normalizeImageUrl(item.backdropUrl || item.posterUrl);
  const latestEp = item.type === 'series' ? getLatestEpisodeNumber(item) : null;
  const playHref = latestEp ? getEpisodeUrl(item.id, latestEp) : getMediaUrl(item.id);
  const detailsHref = getMediaUrl(item.id);

  React.useEffect(() => {
    setIsPortraitBackdrop(false);
  }, [heroImage]);

  return (
    <section className="relative w-full h-[60vh] min-h-[450px] max-h-[640px] overflow-hidden select-none border-b border-[#262626]/60">
      <div className="absolute inset-0 z-0 bg-[#0d0d0d]">
        {heroImage && (
          <img
            src={heroImage}
            alt={item.title}
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              const img = e.currentTarget;
              setIsPortraitBackdrop(img.naturalHeight > img.naturalWidth);
            }}
            className={`w-full h-full object-cover object-[center_20%] transition-all duration-500 ${
              isPortraitBackdrop
                ? 'scale-110 blur-xl opacity-45'
                : 'filter brightness-[0.78] contrast-[1.05]'
            }`}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d] via-[#0d0d0d]/65 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d0d0d] via-[#0d0d0d]/75 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto h-full px-4 md:px-8 flex flex-col justify-end pb-12 md:pb-14">
        <div className="max-w-2xl space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-300">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span>
              {item.isEgyAnimeExclusive ? 'حصري على EgyAnime' : 'مترجم الآن بأعلى دقة FHD'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight text-balance drop-shadow-md">
            {item.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 text-xs md:text-sm text-neutral-300 font-medium">
            {typeof item.rating === 'number' && (
              <>
                <div className="flex items-center gap-1 text-white font-bold">
                  <Star className="w-3.5 h-3.5 fill-white text-white" />
                  <span className="tabular-nums">{item.rating.toFixed(1)}</span>
                </div>
                <span className="text-neutral-600">·</span>
              </>
            )}
            <span className="tabular-nums">{item.releaseYear}</span>
            {item.ageRating && (
              <>
                <span className="text-neutral-600">·</span>
                <span className="text-neutral-300">{item.ageRating}</span>
              </>
            )}
            {item.duration && (
              <>
                <span className="text-neutral-600">·</span>
                <span>{item.duration}</span>
              </>
            )}
            <span className="text-neutral-600">·</span>
            <span className="text-white font-medium">
              {(item.views || 0).toLocaleString('ar-EG')} مشاهدة
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            {(item.genres || []).map((g, i) => (
              <React.Fragment key={g}>
                <span className="hover:text-white transition-colors">{g}</span>
                {i < (item.genres?.length || 0) - 1 && <span className="text-neutral-600">·</span>}
              </React.Fragment>
            ))}
          </div>

          <p className="text-sm md:text-base text-neutral-300 line-clamp-3 leading-relaxed max-w-xl text-balance">
            {item.synopsis}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href={playHref}
              onClick={(e) => {
                e.preventDefault();
                onPlay(item);
              }}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-white hover:bg-neutral-200 text-[#0d0d0d] font-black text-sm shadow-md transition-all transform hover:scale-[1.02] active:scale-95"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
              <span>مشاهدة الآن</span>
            </a>

            <button
              onClick={() => onToggleList(item.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                isSavedInList
                  ? 'bg-white/15 border-white text-white'
                  : 'bg-[#161616]/90 border-[#262626] text-neutral-200 hover:bg-[#1f1f1f] hover:border-white/50'
              }`}
            >
              {isSavedInList ? (
                <>
                  <Check className="w-4 h-4 text-white" />
                  <span>في قائمتي</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>إضافة لقائمتي</span>
                </>
              )}
            </button>

            <a
              href={detailsHref}
              onClick={(e) => {
                e.preventDefault();
                onMoreInfo(item);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#161616]/90 hover:bg-[#1f1f1f] border border-[#262626] hover:border-neutral-500 text-neutral-200 text-sm font-semibold transition-colors"
            >
              <Info className="w-4 h-4 text-neutral-400" />
              <span>التفاصيل</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
