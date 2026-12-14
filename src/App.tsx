/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  MediaItem,
  CategoryId,
  CATEGORIES_ORDERED,
  AdSettings
} from './types';
import {
  getStoredMediaItems,
  EGYANIME_MEDIA_STORAGE_KEY,
  resetMediaCatalogToDefault,
  getMyListIds,
  toggleMyList,
  isAdminLoggedIn,
  logoutAdmin,
  recordMediaView,
  subscribeToGlobalMediaCatalog,
  fetchGlobalMediaCatalog,
  subscribeToAdSettings,
  getStoredAdSettings,
  testFirestoreConnection
} from './services/storage';

import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { BrandHub } from './components/BrandHub';
import { CategoryRow } from './components/CategoryRow';
import { Top10Row } from './components/Top10Row';
import { MediaCard } from './components/MediaCard';
import { MediaPage } from './components/MediaPage';
import { LatestEpisodesRow } from './components/LatestEpisodesRow';
import { getLatestEpisodeNumber } from './utils/imageHelper';
import {
  parseAppRoute,
  ParsedAppRoute,
  getHomeUrl,
  getMediaUrl,
  getMoviePlayUrl,
  getEpisodeUrl
} from './utils/routes';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminDashboard } from './components/AdminDashboard';
import { EgyAnimeIntroModal } from './components/EgyAnimeIntroModal';
import { EgyAnimeLogo } from './components/EgyAnimeLogo';
import { SmartBannerAd } from './components/SmartBannerAd';

import {
  Film,
  Bookmark,
  Search,
  Shield,
  ArrowRight
} from 'lucide-react';

export default function App() {
  const [mediaItems, setMediaItems] = useState<MediaItem[]>(getStoredMediaItems);
  const [isCatalogLoaded, setIsCatalogLoaded] = useState<boolean>(false);
  const [myListIds, setMyListIds] = useState<string[]>(getMyListIds);
  const [isAdmin, setIsAdmin] = useState<boolean>(isAdminLoggedIn);

  const initialRoute = useMemo(() => parseAppRoute(), []);
  const [route, setRoute] = useState<ParsedAppRoute>(initialRoute);
  const [activeTab, setActiveTab] = useState<string>(initialRoute.tab || 'home');
  const [searchQuery, setSearchQuery] = useState<string>(initialRoute.search || '');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<CategoryId | null>(null);

  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState<boolean>(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState<boolean>(false);
  const [isIntroOpen, setIsIntroOpen] = useState<boolean>(false);

  const [adSettings, setAdSettings] = useState<AdSettings>(getStoredAdSettings);

  useEffect(() => {
    try {
      if (adSettings?.isEnabled && adSettings?.headerScript) {
        const existing = document.getElementById('egyanime-injected-header-script');
        if (existing) existing.remove();

        const container = document.createElement('div');
        container.id = 'egyanime-injected-header-script';
        container.innerHTML = adSettings.headerScript;
        Array.from(container.childNodes).forEach(node => {
          if (node.nodeName === 'SCRIPT') {
            const oldScript = node as HTMLScriptElement;
            const s = document.createElement('script');
            Array.from(oldScript.attributes).forEach(attr => s.setAttribute(attr.name, attr.value));
            if (oldScript.innerHTML) s.innerHTML = oldScript.innerHTML;
            document.head.appendChild(s);
          }
        });
      }
    } catch (e) {
      console.warn('Ad script injection notice:', e);
    }
  }, [adSettings]);

  useEffect(() => {
    testFirestoreConnection();

    fetchGlobalMediaCatalog()
      .then((items) => {
        setMediaItems(items);
        setIsCatalogLoaded(true);
      })
      .catch(() => {
        setIsCatalogLoaded(true);
      });

    const unsubscribeCatalog = subscribeToGlobalMediaCatalog((cloudItems) => {
      setMediaItems(cloudItems);
      setIsCatalogLoaded(true);
    });

    const unsubscribeAds = subscribeToAdSettings((newAds) => {
      setAdSettings(newAds);
    });

    return () => {
      if (typeof unsubscribeCatalog === 'function') unsubscribeCatalog();
      if (typeof unsubscribeAds === 'function') unsubscribeAds();
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const next = parseAppRoute();
      setIsAdminDashboardOpen(false);
      setIsAdminLoginOpen(false);
      setIsIntroOpen(false);
      setRoute(next);
      if (next.mode === 'home') {
        setActiveTab(next.tab || 'home');
        setSearchQuery(next.search || '');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const pushPath = useCallback((targetPath: string, replace = false) => {
    const current = window.location.pathname + window.location.search;
    if (current !== targetPath) {
      if (replace) {
        window.history.replaceState({}, '', targetPath);
      } else {
        window.history.pushState({}, '', targetPath);
      }
    }
  }, []);

  const navigateHome = useCallback((tab: string = 'home') => {
    setIsAdminDashboardOpen(false);
    setIsAdminLoginOpen(false);
    setIsIntroOpen(false);
    setActiveTab(tab);
    setSearchQuery('');
    setSelectedCategoryFilter(null);
    setRoute({ mode: 'home', tab });
    pushPath(getHomeUrl(tab));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pushPath]);

  const navigateToMedia = useCallback((item: MediaItem, autoplay = false) => {
    setIsAdminDashboardOpen(false);
    setIsAdminLoginOpen(false);
    setIsIntroOpen(false);
    setSearchQuery('');
    if (autoplay && item.type === 'series') {
      const latestEp = getLatestEpisodeNumber(item);
      if (latestEp !== null) {
        setRoute({
          mode: 'episode',
          watchId: item.id,
          epParam: String(latestEp),
          autoplay: true
        });
        pushPath(getEpisodeUrl(item.id, latestEp));
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    setRoute({
      mode: 'details',
      watchId: item.id,
      autoplay,
      isPlay: autoplay && item.type === 'movie'
    });
    pushPath(autoplay && item.type === 'movie' ? getMoviePlayUrl(item.id) : getMediaUrl(item.id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pushPath]);

  const navigateToEpisode = useCallback((item: MediaItem, epNumberOrId: number | string) => {
    setIsAdminDashboardOpen(false);
    setIsAdminLoginOpen(false);
    setIsIntroOpen(false);
    setSearchQuery('');
    let epNumber: number | string = epNumberOrId;

    if (item.seasons) {
      for (const s of item.seasons) {
        const matched = s.episodes?.find(
          e => e.id === String(epNumberOrId) || String(e.episodeNumber) === String(epNumberOrId)
        );
        if (matched && typeof matched.episodeNumber === 'number') {
          epNumber = matched.episodeNumber;
          break;
        }
      }
    }

    setRoute({
      mode: 'episode',
      watchId: item.id,
      epParam: String(epNumber),
      autoplay: true
    });
    pushPath(getEpisodeUrl(item.id, epNumber));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pushPath]);

  const activeRouteItem = useMemo(() => {
    if (route.mode === 'home' || !route.watchId) return null;
    return mediaItems.find(i => i.id === route.watchId) || null;
  }, [route.mode, route.watchId, mediaItems]);

  useEffect(() => {
    if (!activeRouteItem || route.mode === 'home') return;
    const params = new URLSearchParams(window.location.search);
    if (params.has('watch')) {
      let targetUrl = getMediaUrl(activeRouteItem.id);
      if (route.mode === 'episode' && route.epParam) {
        let epNum: number | string = route.epParam;
        if (activeRouteItem.seasons) {
          for (const s of activeRouteItem.seasons) {
            const matched = s.episodes?.find(
              e => e.id === route.epParam || String(e.episodeNumber) === String(route.epParam)
            );
            if (matched) {
              epNum = matched.episodeNumber;
              break;
            }
          }
        }
        targetUrl = getEpisodeUrl(activeRouteItem.id, epNum);
      }
      pushPath(targetUrl, true);
    }
  }, [activeRouteItem, route.mode, route.epParam, pushPath]);

  const isInvalidEpisodeRoute = useMemo(() => {
    if (route.mode !== 'episode' || !activeRouteItem) return false;
    if (activeRouteItem.type === 'movie') return true;
    const targetNum = Number(route.epParam);
    for (const s of activeRouteItem.seasons || []) {
      const found = s.episodes?.find(
        e => e.episodeNumber === targetNum || String(e.id) === String(route.epParam)
      );
      if (found) return false;
    }
    return true;
  }, [route.mode, route.epParam, activeRouteItem]);

  useEffect(() => {
    const origin = window.location.origin;
    const setMeta = (name: string, content: string, isProperty = false) => {
      const attr = isProperty ? 'property' : 'name';
      let meta = document.querySelector(`meta[${attr}="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attr, name);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    const setCanonical = (href: string) => {
      let link = document.getElementById('egyanime-canonical-link') as HTMLLinkElement | null;
      if (!link) {
        link = document.querySelector('link[rel="canonical"]');
      }
      if (!link) {
        link = document.createElement('link');
        link.id = 'egyanime-canonical-link';
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    };

    const setRelLink = (rel: 'prev' | 'next', href: string | null) => {
      const existing = document.querySelector(`link[rel="${rel}"][data-egyanime-nav="true"]`);
      if (!href) {
        if (existing) existing.remove();
        return;
      }
      const linkEl = (existing as HTMLLinkElement) || document.createElement('link');
      linkEl.setAttribute('rel', rel);
      linkEl.setAttribute('href', href);
      linkEl.setAttribute('data-egyanime-nav', 'true');
      if (!existing) document.head.appendChild(linkEl);
    };

    let script = document.getElementById('egyanime-schema-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'egyanime-schema-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    const is404 =
      route.mode === 'notfound' ||
      (route.mode !== 'home' && isCatalogLoaded && (!activeRouteItem || isInvalidEpisodeRoute));

    if (is404) {
      setRelLink('prev', null);
      setRelLink('next', null);
      const pageTitle = 'الصفحة غير موجودة (404) | ايجي أنمي EgyAnime';
      const metaDesc = 'عذراً، الصفحة أو الأنمي المطلوب غير متوفر حالياً على منصة ايجي أنمي EgyAnime.';
      document.title = pageTitle;
      setMeta('robots', 'noindex, nofollow');
      setMeta('googlebot', 'noindex, nofollow');
      setMeta('description', metaDesc);
      setMeta('og:title', pageTitle, true);
      setMeta('og:description', metaDesc, true);
      setMeta('og:url', `${origin}/`, true);
      setCanonical(`${origin}/`);
      script.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: pageTitle,
        description: metaDesc,
        url: `${origin}/`,
        inLanguage: 'ar'
      });
      return;
    }

    if (activeRouteItem && (route.mode === 'details' || route.mode === 'episode')) {
      const isMovie = activeRouteItem.type === 'movie';
      let currentEpNumber: number | null = null;
      let prevEpUrl: string | null = null;
      let nextEpUrl: string | null = null;
      let matchedEpisodeDesc = '';
      let matchedSeasonNum = 1;

      if (!isMovie && route.mode === 'episode' && activeRouteItem.seasons) {
        const flatEps: Array<{ seasonNum: number; epNum: number; desc: string }> = [];
        for (const s of activeRouteItem.seasons) {
          for (const e of s.episodes || []) {
            if (typeof e.episodeNumber === 'number') {
              flatEps.push({ seasonNum: s.seasonNumber || 1, epNum: e.episodeNumber, desc: e.description || '' });
            }
          }
        }
        flatEps.sort((a, b) => a.epNum - b.epNum);
        const targetNum = Number(route.epParam);
        const idx = flatEps.findIndex(e => e.epNum === targetNum);
        if (idx >= 0) {
          currentEpNumber = flatEps[idx].epNum;
          matchedSeasonNum = flatEps[idx].seasonNum;
          matchedEpisodeDesc = flatEps[idx].desc;
          if (idx > 0) prevEpUrl = `${origin}${getEpisodeUrl(activeRouteItem.id, flatEps[idx - 1].epNum)}`;
          if (idx < flatEps.length - 1) nextEpUrl = `${origin}${getEpisodeUrl(activeRouteItem.id, flatEps[idx + 1].epNum)}`;
        }
      }

      const canonicalPath =
        !isMovie && currentEpNumber !== null
          ? getEpisodeUrl(activeRouteItem.id, currentEpNumber)
          : getMediaUrl(activeRouteItem.id);
      const currentUrl = `${origin}${canonicalPath}`;

      const engSuffix = activeRouteItem.originalTitle ? ` (${activeRouteItem.originalTitle})` : '';
      const pageTitle = isMovie
        ? `مشاهدة فيلم الأنمي ${activeRouteItem.title}${engSuffix} (${activeRouteItem.releaseYear}) مترجم كامل HD | ايجي أنمي EgyAnime`
        : currentEpNumber !== null
          ? `مشاهدة أنمي ${activeRouteItem.title} الحلقة ${currentEpNumber} مترجمة HD اون لاين | ايجي أنمي EgyAnime`
          : `مشاهدة أنمي ${activeRouteItem.title}${engSuffix} (${activeRouteItem.releaseYear}) كامل مترجم FHD | ايجي أنمي EgyAnime`;

      const metaDesc = isMovie
        ? `مشاهدة وتحميل فيلم الأنمي ${activeRouteItem.title}${engSuffix} (${activeRouteItem.releaseYear}) ${activeRouteItem.genres?.join('، ') || ''} مترجم كامل بجودة 1080p FHD على ايجي أنمي EgyAnime.`
        : currentEpNumber !== null
          ? `مشاهدة وتحميل أنمي ${activeRouteItem.title} الحلقة ${currentEpNumber} (${activeRouteItem.releaseYear}) مترجمة كاملة بجودة عالية 1080p FHD على ايجي أنمي EgyAnime.`
          : `مشاهدة وتحميل أنمي ${activeRouteItem.title}${engSuffix} (${activeRouteItem.releaseYear}) كامل جميع الحلقات مترجم بجودة 1080p FHD على ايجي أنمي EgyAnime.`;

      const posterImg = activeRouteItem.posterUrl || activeRouteItem.backdropUrl || '';
      const robotsValue = route.isPlay
        ? 'noindex, follow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

      document.title = pageTitle;
      setMeta('robots', robotsValue);
      setMeta('googlebot', robotsValue);
      setMeta('description', metaDesc);
      setMeta('og:title', pageTitle, true);
      setMeta('og:description', metaDesc, true);
      setMeta('og:url', currentUrl, true);
      setCanonical(currentUrl);
      setRelLink('prev', prevEpUrl);
      setRelLink('next', nextEpUrl);
      if (posterImg) {
        setMeta('og:image', posterImg, true);
        setMeta('og:image:alt', pageTitle, true);
        setMeta('twitter:image', posterImg);
      }
      setMeta('og:type', isMovie ? 'video.movie' : currentEpNumber !== null ? 'video.episode' : 'video.tv_show', true);
      setMeta('twitter:title', pageTitle);
      setMeta('twitter:description', metaDesc);

      const categoryNames: Record<string, string> = {
        anime_seasonal: 'أنميات الموسم المستمرة مترجمة',
        anime_action: 'أنميات أكشن وشونين مترجمة',
        anime_fantasy: 'أنميات فانتازيا وإيسيكاي مترجمة',
        anime_drama: 'أنميات دراما وغموض مترجمة',
        anime_movies: 'أفلام أنمي مترجمة'
      };
      const categoryTabs: Record<string, string> = {
        anime_seasonal: 'seasonal',
        anime_action: 'action',
        anime_fantasy: 'fantasy',
        anime_drama: 'drama',
        anime_movies: 'movies'
      };
      const catLabel = categoryNames[activeRouteItem.categoryId] || 'مسلسلات وأفلام أنمي مترجمة';
      const catTab = categoryTabs[activeRouteItem.categoryId] || 'home';

      const mainEntity: Record<string, unknown> = isMovie
        ? {
            '@type': 'Movie',
            name: activeRouteItem.title,
            alternateName: activeRouteItem.originalTitle || undefined,
            image: posterImg || undefined,
            description: activeRouteItem.synopsis || metaDesc,
            datePublished: `${activeRouteItem.releaseYear}-01-01`,
            genre: activeRouteItem.genres,
            inLanguage: 'ar',
            url: currentUrl
          }
        : currentEpNumber !== null
          ? {
              '@type': 'TVEpisode',
              name: `${activeRouteItem.title} - الحلقة ${currentEpNumber}`,
              episodeNumber: currentEpNumber,
              description: matchedEpisodeDesc || activeRouteItem.synopsis || metaDesc,
              image: posterImg || undefined,
              inLanguage: 'ar',
              url: currentUrl,
              partOfSeason: {
                '@type': 'TVSeason',
                seasonNumber: matchedSeasonNum,
                name: `الموسم ${matchedSeasonNum}`
              },
              partOfSeries: {
                '@type': 'TVSeries',
                name: activeRouteItem.title,
                url: `${origin}${getMediaUrl(activeRouteItem.id)}`
              }
            }
          : {
              '@type': 'TVSeries',
              name: activeRouteItem.title,
              alternateName: activeRouteItem.originalTitle || undefined,
              image: posterImg || undefined,
              description: activeRouteItem.synopsis || metaDesc,
              datePublished: `${activeRouteItem.releaseYear}-01-01`,
              genre: activeRouteItem.genres,
              numberOfSeasons: activeRouteItem.seasons?.length || undefined,
              inLanguage: 'ar',
              url: currentUrl
            };

      script.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          mainEntity,
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${origin}/` },
              { '@type': 'ListItem', position: 2, name: catLabel, item: `${origin}${getHomeUrl(catTab)}` },
              { '@type': 'ListItem', position: 3, name: activeRouteItem.title, item: `${origin}${getMediaUrl(activeRouteItem.id)}` },
              ...(currentEpNumber !== null
                ? [{ '@type': 'ListItem', position: 4, name: `الحلقة ${currentEpNumber}`, item: currentUrl }]
                : [])
            ]
          }
        ]
      });
    } else if (searchQuery.trim()) {
      setRelLink('prev', null);
      setRelLink('next', null);
      const searchTitle = `نتائج البحث عن "${searchQuery.trim()}" | ايجي أنمي EgyAnime`;
      const searchDesc = `نتائج البحث عن ${searchQuery.trim()} في مسلسلات وأفلام الأنمي على ايجي أنمي EgyAnime.`;
      document.title = searchTitle;
      setMeta('robots', 'noindex, follow');
      setMeta('googlebot', 'noindex, follow');
      setMeta('description', searchDesc);
      setMeta('og:title', searchTitle, true);
      setMeta('og:description', searchDesc, true);
      setMeta('og:url', `${origin}/`, true);
      setCanonical(`${origin}/`);
    } else {
      setRelLink('prev', null);
      setRelLink('next', null);
      const isMyList = activeTab === 'mylist';
      const tabTitles: Record<string, string> = {
        home: 'ايجي أنمي EgyAnime | موقع مشاهدة وتحميل مسلسلات وأفلام الأنمي المترجمة',
        seasonal: 'أنميات الموسم المستمرة مترجمة كاملة HD | ايجي أنمي EgyAnime',
        action: 'أنميات أكشن وشونين وقتال مترجمة HD | ايجي أنمي EgyAnime',
        fantasy: 'أنميات فانتازيا وإيسيكاي وسحر مترجمة كاملة HD | ايجي أنمي EgyAnime',
        drama: 'أنميات دراما وغموض ونفسي مترجمة HD | ايجي أنمي EgyAnime',
        movies: 'أفلام أنمي سينمائية مترجمة كاملة 4K HD | ايجي أنمي EgyAnime',
        series: 'جميع مسلسلات الأنمي المترجمة كاملة HD | ايجي أنمي EgyAnime',
        mylist: 'قائمتي الخاصة | ايجي أنمي EgyAnime'
      };
      const pageTitle = tabTitles[activeTab] || tabTitles.home;
      const homeDesc =
        'موقع ايجي أنمي EgyAnime الرسمي لمشاهدة وتحميل أحدث مسلسلات وأفلام الأنمي المترجمة للعربية (أنميات الموسم، أكشن، فانتازيا، دراما، أفلام أنمي) كاملة مجاناً وبأعلى جودة FHD.';
      const canonicalHome = activeTab && activeTab !== 'home' && !isMyList ? `${origin}${getHomeUrl(activeTab)}` : `${origin}/`;
      const robotsVal = isMyList ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
      document.title = pageTitle;
      setMeta('robots', robotsVal);
      setMeta('googlebot', robotsVal);
      setMeta('description', homeDesc);
      setMeta('og:title', pageTitle, true);
      setMeta('og:description', homeDesc, true);
      setMeta('og:url', canonicalHome, true);
      setCanonical(canonicalHome);
    }
  }, [activeRouteItem, route.mode, route.epParam, route.isPlay, isCatalogLoaded, isInvalidEpisodeRoute, searchQuery, activeTab]);
  const featuredItem = useMemo(() => {
    return mediaItems.find(i => i.isFeatured) || mediaItems[0];
  }, [mediaItems]);

  const handleSaveItems = (newItems: MediaItem[]) => {
    setMediaItems(newItems);
    try {
      localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(newItems));
    } catch {
      // ignore
    }
  };

  const handleResetCatalog = async () => {
    const defaultData = await resetMediaCatalogToDefault();
    setMediaItems(defaultData);
  };

  const handleToggleWatchlist = useCallback((id: string) => {
    const updated = toggleMyList(id);
    setMyListIds(updated);
  }, []);

  const isSavedInList = useCallback((id: string) => myListIds.includes(id), [myListIds]);

  const handleAdminLoginSuccess = () => {
    setIsAdmin(true);
    setIsAdminDashboardOpen(true);
  };

  const handleAdminLogout = () => {
    logoutAdmin();
    setIsAdmin(false);
    setIsAdminDashboardOpen(false);
  };

  const handleRecordView = useCallback((mediaId: string) => {
    const updated = recordMediaView(mediaId);
    setMediaItems(updated);
  }, []);

  const handleSelectCategoryFromHub = (categoryId: CategoryId) => {
    setSelectedCategoryFilter(categoryId);
    const element = document.getElementById(`section-${categoryId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const filteredMediaList = useMemo(() => {
    let result = mediaItems;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return result.filter(item => {
        const latestEp = getLatestEpisodeNumber(item);
        const latestEpQueries =
          latestEp !== null
            ? [
                `الحلقة ${latestEp}`,
                `الحلقه ${latestEp}`,
                `حلقة ${latestEp}`,
                `حلقه ${latestEp}`,
                `الحلقة${latestEp}`,
                `حلقة${latestEp}`,
                `${item.title} ${latestEp}`,
                `${item.title} الحلقة ${latestEp}`,
                `${item.title} Episode ${latestEp}`
              ].map(s => s.toLowerCase())
            : [];

        const matchesLatestEp = latestEpQueries.some(term => term.includes(q) || q.includes(term));

        const matchesEpisodeDesc =
          item.type === 'series' &&
          item.seasons?.some(s =>
            s.episodes?.some(
              ep =>
                (ep.description && ep.description.toLowerCase().includes(q)) ||
                (ep.title && ep.title.toLowerCase().includes(q))
            )
          );

        return (
          item.title.toLowerCase().includes(q) ||
          matchesLatestEp ||
          matchesEpisodeDesc ||
          (item.originalTitle && item.originalTitle.toLowerCase().includes(q)) ||
          (Array.isArray(item.genres) && item.genres.some(g => g.toLowerCase().includes(q))) ||
          (item.synopsis && item.synopsis.toLowerCase().includes(q)) ||
          (item.keywords && item.keywords.some(k => k.toLowerCase().includes(q)))
        );
      });
    }

    if (activeTab === 'seasonal') {
      result = result.filter(item => item.categoryId === 'anime_seasonal');
    } else if (activeTab === 'action') {
      result = result.filter(item => item.categoryId === 'anime_action');
    } else if (activeTab === 'fantasy') {
      result = result.filter(item => item.categoryId === 'anime_fantasy');
    } else if (activeTab === 'drama') {
      result = result.filter(item => item.categoryId === 'anime_drama');
    } else if (activeTab === 'movies') {
      result = result.filter(item => item.type === 'movie' || item.categoryId === 'anime_movies');
    } else if (activeTab === 'series') {
      result = result.filter(item => item.type === 'series');
    } else if (activeTab === 'mylist') {
      result = result.filter(item => myListIds.includes(item.id));
    }

    if (selectedCategoryFilter && activeTab !== 'home') {
      result = result.filter(item => item.categoryId === selectedCategoryFilter);
    }

    return result;
  }, [mediaItems, searchQuery, activeTab, selectedCategoryFilter, myListIds]);

  const isWatchRoute = (route.mode === 'details' || route.mode === 'episode' || route.mode === 'notfound') && !searchQuery.trim();

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-[#e8e8e8] flex flex-col selection:bg-white selection:text-[#0d0d0d]">
      <Navbar
        activeTab={isWatchRoute ? '' : activeTab}
        onSelectTab={(tab) => navigateHome(tab)}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim() && route.mode !== 'home') {
            setRoute({ mode: 'home', tab: 'home' });
            pushPath('/', true);
          }
        }}
        isAdmin={isAdmin}
        hideAdminBar={isWatchRoute}
        onOpenAdminLogin={() => setIsAdminLoginOpen(true)}
        onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
        onAdminLogout={handleAdminLogout}
        myListCount={myListIds.length}
      />

      <main className="flex-1 pb-16">
        {searchQuery.trim() ? (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
                  <Search className="w-5 h-5 text-white" />
                  <span>نتائج البحث عن: "{searchQuery}"</span>
                </h1>
                <p className="text-xs text-neutral-400 mt-1">
                  تم العثور على {filteredMediaList.length} أنمي
                </p>
              </div>

              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-neutral-300 hover:text-white underline"
              >
                مسح البحث
              </button>
            </div>

            {filteredMediaList.length === 0 ? (
              <div className="py-20 text-center text-neutral-400 space-y-3">
                <Search className="w-12 h-12 text-neutral-600 mx-auto" />
                <p className="text-base">لم نتمكن من العثور على أي أنمي يطابق بحثك.</p>
                <p className="text-xs text-neutral-500">جرب البحث بالاسم الإنجليزي أو تصفح الأقسام الرئيسية.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {filteredMediaList.map(item => (
                  <MediaCard
                    key={item.id}
                    item={item}
                    onPlay={(target) => navigateToMedia(target, true)}
                    onOpenDetails={(target) => navigateToMedia(target, false)}
                    isSavedInList={isSavedInList(item.id)}
                    onToggleList={handleToggleWatchlist}
                  />
                ))}
              </div>
            )}
          </div>
        ) : isWatchRoute ? (
          route.mode !== 'notfound' && activeRouteItem && !isInvalidEpisodeRoute ? (
            <MediaPage
              item={activeRouteItem}
              allItems={mediaItems}
              mode={route.mode === 'episode' ? 'episode' : 'details'}
              epParam={route.epParam}
              autoplay={route.autoplay}
              adSettings={adSettings}
              isSavedInList={isSavedInList(activeRouteItem.id)}
              isItemSaved={isSavedInList}
              onToggleList={handleToggleWatchlist}
              onNavigateHome={navigateHome}
              onNavigateToMedia={navigateToMedia}
              onNavigateToEpisode={navigateToEpisode}
              onRecordView={handleRecordView}
            />
          ) : !isCatalogLoaded ? (
            <div className="max-w-3xl mx-auto px-4 py-28 text-center space-y-4">
              <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto" />
              <p className="text-sm text-neutral-400 font-medium">جاري تحميل صفحة الأنمي...</p>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
              <Film className="w-14 h-14 text-neutral-600 mx-auto" />
              <h1 className="text-2xl font-black text-white">الصفحة غير موجودة</h1>
              <p className="text-sm text-neutral-400">
                تعذر العثور على الأنمي المطلوب. ربما تم حذفه أو تغيير رابطه.
              </p>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigateHome('home');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] text-sm font-black transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                <span>العودة للصفحة الرئيسية</span>
              </a>
            </div>
          )
        ) : activeTab === 'home' ? (
          <div>
            {featuredItem && (
              <HeroBanner
                item={featuredItem}
                onPlay={(target) => navigateToMedia(target, true)}
                onMoreInfo={(target) => navigateToMedia(target, false)}
                isSavedInList={isSavedInList(featuredItem.id)}
                onToggleList={handleToggleWatchlist}
              />
            )}

            <BrandHub onSelectCategory={handleSelectCategoryFromHub} />

            {mediaItems.length === 0 ? (
              <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
                <Film className="w-12 h-12 text-neutral-600 mx-auto" />
                <p className="text-base font-bold text-white">لا توجد أعمال أنمي في الكتالوج حالياً</p>
                <p className="text-xs text-neutral-400">
                  يمكنك إضافة مسلسلات وأفلام أنمي جديدة من لوحة التحكم، أو استعادة القائمة الافتراضية.
                </p>
              </div>
            ) : (
              <>
                <LatestEpisodesRow
                  items={mediaItems}
                  onPlayEpisode={(item, epId) => navigateToEpisode(item, epId)}
                  onOpenDetails={(target) => navigateToMedia(target, false)}
                />

                {adSettings.isEnabled && adSettings.homeBannerHtml?.trim() && (
                  <div className="max-w-7xl mx-auto px-4 md:px-8 my-5">
                    <SmartBannerAd
                      variant="home"
                      customHtml={adSettings.homeBannerHtml}
                      isCustomEnabled={adSettings.isEnabled}
                    />
                  </div>
                )}

                <Top10Row
                  items={mediaItems}
                  onPlay={(target) => navigateToMedia(target, true)}
                  onOpenDetails={(target) => navigateToMedia(target, false)}
                  isSavedInList={isSavedInList}
                  onToggleList={handleToggleWatchlist}
                />

                <div id="section-anime_seasonal">
                  <CategoryRow
                    category={CATEGORIES_ORDERED[0]}
                    items={mediaItems.filter(i => i.categoryId === 'anime_seasonal')}
                    onPlay={(target) => navigateToMedia(target, true)}
                    onOpenDetails={(target) => navigateToMedia(target, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={handleToggleWatchlist}
                  />
                </div>

                <div id="section-anime_action">
                  <CategoryRow
                    category={CATEGORIES_ORDERED[1]}
                    items={mediaItems.filter(i => i.categoryId === 'anime_action')}
                    onPlay={(target) => navigateToMedia(target, true)}
                    onOpenDetails={(target) => navigateToMedia(target, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={handleToggleWatchlist}
                  />
                </div>

                {adSettings.isEnabled &&
                  adSettings.episodesBannerHtml?.trim() &&
                  adSettings.episodesBannerHtml.trim() !== (adSettings.homeBannerHtml || '').trim() && (
                  <div className="max-w-7xl mx-auto px-4 md:px-8 my-5">
                    <SmartBannerAd
                      variant="episodes"
                      customHtml={adSettings.episodesBannerHtml}
                      isCustomEnabled={adSettings.isEnabled}
                    />
                  </div>
                )}

                <div id="section-anime_fantasy">
                  <CategoryRow
                    category={CATEGORIES_ORDERED[2]}
                    items={mediaItems.filter(i => i.categoryId === 'anime_fantasy')}
                    onPlay={(target) => navigateToMedia(target, true)}
                    onOpenDetails={(target) => navigateToMedia(target, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={handleToggleWatchlist}
                  />
                </div>

                <div id="section-anime_drama">
                  <CategoryRow
                    category={CATEGORIES_ORDERED[3]}
                    items={mediaItems.filter(i => i.categoryId === 'anime_drama')}
                    onPlay={(target) => navigateToMedia(target, true)}
                    onOpenDetails={(target) => navigateToMedia(target, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={handleToggleWatchlist}
                  />
                </div>

                <div id="section-anime_movies">
                  <CategoryRow
                    category={CATEGORIES_ORDERED[4]}
                    items={mediaItems.filter(i => i.categoryId === 'anime_movies')}
                    onPlay={(target) => navigateToMedia(target, true)}
                    onOpenDetails={(target) => navigateToMedia(target, false)}
                    isSavedInList={isSavedInList}
                    onToggleList={handleToggleWatchlist}
                  />
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-white">
                  {activeTab === 'seasonal' && 'أنميات الموسم المستمرة المترجمة'}
                  {activeTab === 'action' && 'أنميات الأكشن والشونين المترجمة'}
                  {activeTab === 'fantasy' && 'أنميات الفانتازيا والإيسيكاي المترجمة'}
                  {activeTab === 'drama' && 'أنميات الدراما والغموض المترجمة'}
                  {activeTab === 'movies' && 'أفلام الأنمي السينمائية المترجمة'}
                  {activeTab === 'series' && 'قائمة مسلسلات الأنمي الكاملة'}
                  {activeTab === 'mylist' && 'قائمتي الخاصة'}
                </h1>
                <p className="text-xs text-neutral-400 mt-1">
                  {activeTab === 'mylist'
                    ? 'الأعمال التي قمت بحفظها لمشاهدتها لاحقاً'
                    : `عرض وتصفح أحدث أعمال الأنمي المترجمة (${filteredMediaList.length} عمل)`}
                </p>
              </div>
            </div>

            {filteredMediaList.length === 0 ? (
              <div className="py-24 text-center text-neutral-400 space-y-3">
                {activeTab === 'mylist' ? (
                  <>
                    <Bookmark className="w-12 h-12 text-neutral-600 mx-auto" />
                    <p className="text-base font-semibold">قائمتك فارغة حالياً</p>
                    <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                      يمكنك إضافة أي أنمي أو فيلم إلى قائمتك بالنقر على زر (+) لحفظه والمشاهدة لاحقاً.
                    </p>
                    <button
                      onClick={() => navigateHome('home')}
                      className="mt-4 px-4 py-2 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] text-xs font-black"
                    >
                      تصفح الأنمي الآن
                    </button>
                  </>
                ) : (
                  <>
                    <Film className="w-12 h-12 text-neutral-600 mx-auto" />
                    <p className="text-base">لا توجد أعمال أنمي في هذا التصنيف حالياً.</p>
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {filteredMediaList.map(item => (
                  <MediaCard
                    key={item.id}
                    item={item}
                    onPlay={(target) => navigateToMedia(target, true)}
                    onOpenDetails={(target) => navigateToMedia(target, false)}
                    isSavedInList={isSavedInList(item.id)}
                    onToggleList={handleToggleWatchlist}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="bg-[#121212] border-t border-[#262626] py-8 px-4 md:px-8 text-xs text-neutral-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <EgyAnimeLogo size="sm" onClick={() => setIsIntroOpen(true)} />
            <p className="text-neutral-400 max-w-md text-center md:text-right leading-relaxed text-xs">
              منصة ايجي أنمي EgyAnime المتخصصة في مشاهدة وتحميل أحدث مسلسلات وأفلام الأنمي المترجمة للعربية بأعلى جودة وسيرفرات فائقة السرعة.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-neutral-300">
            <a
              href="https://kube-movie.mmmi10na1010.workers.dev/"
              rel="noopener"
              className="px-3 py-1.5 rounded-lg bg-[#1a1a1a] border border-[#262626] hover:border-white/70 hover:text-white transition-colors"
            >
              كيوبي موفي KuBe Movie
            </a>
            <a
              href="https://egy-turk.mmmi10na1010.workers.dev/"
              rel="noopener"
              className="px-3 py-1.5 rounded-lg bg-[#1a1a1a] border border-[#262626] hover:border-white/70 hover:text-white transition-colors"
            >
              ايجي تورك EGY TURK
            </a>
            <a
              href="https://egyflix.mmmi10na1010.workers.dev/"
              rel="noopener"
              className="px-3 py-1.5 rounded-lg bg-[#1a1a1a] border border-[#262626] hover:border-white/70 hover:text-white transition-colors"
            >
              ايجي فليكس EGYFLIX
            </a>
            {isAdmin && !isWatchRoute && (
              <button
                onClick={() => setIsAdminDashboardOpen(true)}
                className="hover:text-white transition-colors flex items-center gap-1 font-medium"
              >
                <Shield className="w-3.5 h-3.5 text-white" />
                <span>لوحة تحكم المشرف</span>
              </button>
            )}
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-6 pt-5 border-t border-[#262626] flex flex-col sm:flex-row items-center justify-between text-[11px] text-neutral-500 gap-2">
          <span>جميع الحقوق محفوظة © {new Date().getFullYear()} ايجي أنمي EgyAnime</span>
          <span className="font-mono">EgyAnime Stream Engine</span>
        </div>
      </footer>

      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onSuccess={handleAdminLoginSuccess}
      />

      {isAdmin && isAdminDashboardOpen && (
        <AdminDashboard
          items={mediaItems}
          onSaveItems={handleSaveItems}
          onResetCatalog={handleResetCatalog}
          onClose={() => setIsAdminDashboardOpen(false)}
        />
      )}

      <EgyAnimeIntroModal
        isOpen={isIntroOpen}
        onClose={() => setIsIntroOpen(false)}
      />
    </div>
  );
}
