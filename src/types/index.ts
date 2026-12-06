export type CategoryId =
  | 'anime_seasonal'
  | 'anime_action'
  | 'anime_fantasy'
  | 'anime_drama'
  | 'anime_movies'
  | 'egyanime_exclusives';

export interface CategoryInfo {
  id: CategoryId;
  titleAr: string;
  order: number;
  descriptionAr: string;
}

export const CATEGORIES_ORDERED: CategoryInfo[] = [
  {
    id: 'anime_seasonal',
    titleAr: 'أنميات الموسم',
    order: 1,
    descriptionAr: 'أحدث حلقات الأنمي المستمرة لهذا الموسم مترجمة HD'
  },
  {
    id: 'anime_action',
    titleAr: 'أكشن وشونين',
    order: 2,
    descriptionAr: 'أقوى أنميات القتال والمغامرة والشونين الأسطورية'
  },
  {
    id: 'anime_fantasy',
    titleAr: 'فانتازيا وإيسيكاي',
    order: 3,
    descriptionAr: 'عوالم السحر والإيسيكاي والمغامرات الخيالية المترجمة'
  },
  {
    id: 'anime_drama',
    titleAr: 'دراما وغموض',
    order: 4,
    descriptionAr: 'روائع الدراما النفسية والغموض والرياضة المترجمة'
  },
  {
    id: 'anime_movies',
    titleAr: 'أفلام أنمي',
    order: 5,
    descriptionAr: 'أفلام الأنمي اليابانية السينمائية المترجمة بأعلى جودة'
  }
];

export interface ServerSource {
  id: string;
  name: string;
  url: string;
  quality?: string;
  type?: 'embed' | 'direct' | 'youtube';
}

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  description?: string;
  duration?: string;
  thumbnail?: string;
  views?: number;
  servers: ServerSource[];
  downloadUrl?: string;
}

export interface Season {
  id: string;
  seasonNumber: number;
  title: string;
  episodes: Episode[];
}

export type MediaType = 'movie' | 'series';

export interface MediaItem {
  id: string;
  title: string;
  originalTitle?: string;
  type: MediaType;
  categoryId: CategoryId;
  synopsis: string;
  posterUrl: string;
  backdropUrl: string;
  releaseYear: number;
  rating?: number;
  ageRating?: string;
  genres: string[];
  duration?: string;
  isFeatured?: boolean;
  views: number;
  isEgyAnimeExclusive?: boolean;
  status?: 'ongoing' | 'completed';
  keywords?: string[];
  servers?: ServerSource[];
  downloadUrl?: string;
  seasons?: Season[];
  createdAt: string;
  updatedAt?: string;
}

export interface AdminUser {
  username: string;
  role: 'admin';
  isAuthenticated: boolean;
}

export interface AdSettings {
  isEnabled: boolean;
  headerScript: string;
  playerBannerHtml: string;
  homeBannerHtml: string;
  episodesBannerHtml?: string;
  smartlinkUrl?: string;
}
