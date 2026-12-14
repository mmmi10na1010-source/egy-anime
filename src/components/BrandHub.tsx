import React from 'react';
import { Sparkles, Swords, Wand2, Eye, Film, ArrowUpLeft } from 'lucide-react';
import { CategoryId, CATEGORIES_ORDERED } from '../types';
import { getHomeUrl } from '../utils/routes';

const SISTER_PORTALS = [
  {
    id: 'kubemovie',
    url: 'https://kube-movie.mmmi10na1010.workers.dev/',
    first: 'KuBe',
    second: 'Movie',
    secondClass: 'text-[#D4A373]',
    titleAr: 'منصة KuBe Movie',
    descAr: 'أفلام ومسلسلات عربية وأجنبية'
  },
  {
    id: 'egyturk',
    url: 'https://egy-turk.mmmi10na1010.workers.dev/',
    first: 'EGY',
    second: 'TURK',
    secondClass: 'text-neutral-300',
    titleAr: 'منصة EGY TURK',
    descAr: 'مسلسلات وأفلام تركية مترجمة'
  },
  {
    id: 'egyflix',
    url: 'https://egyflix.mmmi10na1010.workers.dev/',
    first: 'EGY',
    second: 'FLIX',
    secondClass: 'text-[#ef4444]',
    titleAr: 'منصة EGYFLIX',
    descAr: 'أفلام ومسلسلات أجنبية وأنيميشن'
  }
];

interface BrandHubProps {
  onSelectCategory: (id: CategoryId) => void;
}

export const BrandHub: React.FC<BrandHubProps> = ({ onSelectCategory }) => {
  const getIcon = (id: CategoryId) => {
    switch (id) {
      case 'anime_seasonal':
        return <Sparkles className="w-5 h-5 text-white group-hover:scale-105 transition-transform" />;
      case 'anime_action':
        return <Swords className="w-5 h-5 text-neutral-200 group-hover:scale-105 transition-transform" />;
      case 'anime_fantasy':
        return <Wand2 className="w-5 h-5 text-neutral-200 group-hover:scale-105 transition-transform" />;
      case 'anime_drama':
        return <Eye className="w-5 h-5 text-neutral-200 group-hover:scale-105 transition-transform" />;
      case 'anime_movies':
        return <Film className="w-5 h-5 text-white group-hover:scale-105 transition-transform" />;
      case 'egyanime_exclusives':
        return <Sparkles className="w-5 h-5 text-white group-hover:scale-105 transition-transform" />;
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-8 py-5 space-y-3.5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {CATEGORIES_ORDERED.map((cat) => {
          const tabMap: Record<string, string> = {
            anime_seasonal: 'seasonal',
            anime_action: 'action',
            anime_fantasy: 'fantasy',
            anime_drama: 'drama',
            anime_movies: 'movies'
          };
          return (
          <a
            key={cat.id}
            href={getHomeUrl(tabMap[cat.id] || 'home')}
            onClick={(e) => {
              e.preventDefault();
              onSelectCategory(cat.id);
            }}
            className="group relative cursor-pointer rounded-xl p-3.5 bg-gradient-to-b from-[#171717] to-[#111111] border border-[#262626] hover:border-white/70 shadow-md hover:shadow-[0_4px_20px_rgba(255,255,255,0.08)] transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-3 h-20"
          >
            <div className="p-2.5 rounded-xl bg-[#0d0d0d] border border-[#262626] group-hover:border-white/50 shrink-0">
              {getIcon(cat.id)}
            </div>

            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold text-white group-hover:text-neutral-200 transition-colors truncate">
                {cat.titleAr}
              </span>
              <span className="text-[11px] text-neutral-400 truncate">
                {cat.descriptionAr}
              </span>
            </div>
          </a>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {SISTER_PORTALS.map((portal) => (
          <a
            key={portal.id}
            href={portal.url}
            rel="noopener"
            title={`الانتقال إلى ${portal.titleAr} - ${portal.descAr}`}
            className="group relative cursor-pointer rounded-xl p-3.5 bg-gradient-to-b from-[#1a1a1a] to-[#111111] border border-[#333333] hover:border-white/80 shadow-md hover:shadow-[0_4px_22px_rgba(255,255,255,0.1)] transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-between gap-2.5 h-20"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="px-2.5 py-2.5 rounded-xl bg-[#0d0d0d] border border-[#262626] group-hover:border-white/60 shrink-0 flex items-center justify-center">
                <span dir="ltr" className="font-black text-xs tracking-tight leading-none">
                  <span className="text-white">{portal.first}</span>
                  <span className={`${portal.secondClass} ml-0.5`}>{portal.second}</span>
                </span>
              </div>

              <div className="flex flex-col min-w-0">
                <span className="text-sm font-bold text-white transition-colors truncate">
                  {portal.titleAr}
                </span>
                <span className="text-[11px] text-neutral-400 truncate">
                  {portal.descAr}
                </span>
              </div>
            </div>
            <ArrowUpLeft className="w-4 h-4 text-white shrink-0 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </a>
        ))}
      </div>
    </section>
  );
};
