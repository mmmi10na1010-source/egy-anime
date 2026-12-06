import React from 'react';
import { Sparkles, Swords, Wand2, Eye, Film, ArrowUpLeft } from 'lucide-react';
import { CategoryId, CATEGORIES_ORDERED } from '../types';

const EGYFLIX_B4_URL = 'https://egyflix.mmmi10na1010.workers.dev/';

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
    <section className="max-w-7xl mx-auto px-4 md:px-8 py-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3.5">
        {CATEGORIES_ORDERED.map((cat) => (
          <div
            key={cat.id}
            onClick={() => onSelectCategory(cat.id)}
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
          </div>
        ))}

        <a
          href={EGYFLIX_B4_URL}
          rel="noopener noreferrer"
          title="الانتقال إلى منصة EGYFLIX - أفلام ومسلسلات أجنبية وانميشن"
          className="group relative cursor-pointer rounded-xl p-3.5 bg-gradient-to-b from-[#1a1a1a] to-[#111111] border border-[#333333] hover:border-white/80 shadow-md hover:shadow-[0_4px_22px_rgba(255,255,255,0.1)] transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-between gap-2.5 h-20"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="px-2 py-2.5 rounded-xl bg-[#0d0d0d] border border-[#262626] group-hover:border-white/60 shrink-0 flex items-center justify-center">
              <span dir="ltr" className="font-black text-xs tracking-tight leading-none">
                <span className="text-white">EGY</span>
                <span className="text-[#ef4444]">FLIX</span>
              </span>
            </div>

            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold text-white transition-colors truncate flex items-center gap-1">
                منصة EGYFLIX
              </span>
              <span className="text-[11px] text-neutral-400 truncate">
                أفلام ومسلسلات أجنبية وانميشن
              </span>
            </div>
          </div>
          <ArrowUpLeft className="w-4 h-4 text-white shrink-0 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>
      </div>
    </section>
  );
};
