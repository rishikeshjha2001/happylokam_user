import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Dimensions,
  StatusBar,
  Alert,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import {
  Menu,
  Search,
  Star,
  MapPin,
  SlidersHorizontal,
  X,
  Ticket,
  Calendar,
  Heart,
  ChevronRight,
  Sparkles,
  User,
  LayoutGrid,
  List,
  Check,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import { DbCategory } from '../../constants/databaseModels';
import { getVenues, getPackages, getCategories } from '../../services/api';
import { getAdminCustomSections, getAdminCustomCategories, getAdvanceFilters } from '../../services/adminSections';
import RoomDatabase from '../../services/roomDatabase';
import { calculateDistanceKm, formatDistance } from '../../utils/distance';
import AdvancedFilterModal, {
  FilterState,
  DEFAULT_FILTERS,
} from '../../components/AdvancedFilterModal';
import PaymentModal from '../../components/PaymentModal';
import SidebarDrawer from '../../components/SidebarDrawer';
import WalletModal from '../../components/WalletModal';
import OtaSync from '../../services/otaSync';
import SwipeTabContainer from '../../components/SwipeTabContainer';
import { resolvePhotoUri } from '../../utils/photo';
import MLRecommendation from '../../services/mlRecommendationEngine';
import {
  detectOccasion,
  OCCASION_HIERARCHIES,
  OccasionHierarchy,
  OccasionSubCategory,
  PRIMARY_CELEBRATION_TABS,
  DEFAULT_ALL_SUBCATEGORIES,
  PrimaryCelebrationTab,
} from '../../constants/celebrationHierarchy';

const { width } = Dimensions.get('window');

const resolveCelebrationTab = (val?: string): string => {
  if (!val) return 'ALL';
  const clean = val.trim().toLowerCase();
  if (clean === 'all' || clean === 'all celebrations') return 'ALL';
  const directMatch = PRIMARY_CELEBRATION_TABS.find(
    (t) => t.id.toLowerCase() === clean || t.label.toLowerCase() === clean
  );
  if (directMatch) return directMatch.id;
  const detected = detectOccasion('', clean);
  if (detected) return detected.id;
  if (clean.includes('wedding') || clean.includes('mandap') || clean.includes('shaadi')) return 'WEDDING';
  if (clean.includes('birthday') || clean.includes('bday')) return 'BIRTHDAY';
  if (clean.includes('corporate') || clean.includes('office')) return 'CORPORATE';
  if (clean.includes('haldi') || clean.includes('sangeet')) return 'HALDI_SANGEET';
  if (clean.includes('anniversary')) return 'ANNIVERSARY';
  if (clean.includes('restro') || clean.includes('restaurant') || clean.includes('cafe') || clean.includes('dining')) return 'RESTAURANT';
  if (clean.includes('cater')) return 'CATERING';
  if (clean.includes('venue') || clean.includes('banquet') || clean.includes('hall')) return 'VENUE';
  if (clean.includes('bachelor')) return 'BACHELOR_PARTY';
  if (clean.includes('kitty')) return 'KITTY_PARTY';
  if (clean.includes('pool')) return 'POOL_PARTY';
  if (clean.includes('puja') || clean.includes('katha') || clean.includes('festive')) return 'FESTIVE_PUJA';
  if (clean.includes('baby')) return 'BABY_SHOWER';
  if (clean.includes('reunion') || clean.includes('farewell')) return 'REUNION';
  return 'ALL';
};

const TRENDING_SEARCH_PROMPTS = [
  { label: '👑 Royal Wedding', query: 'wedding' },
  { label: '🎂 Birthday Party', query: 'birthday' },
  { label: '🍛 Catering Plates', query: 'catering' },
  { label: '🎟️ Gate Passes', query: 'pass' },
  { label: '🌿 LokSafari', query: 'safari' },
  { label: '🎵 DJ & Music', query: 'dj' },
  { label: '⚡ Big Deals', query: 'offer' },
];

const QUICK_FILTER_PILLS = [
  { id: 'pure_veg', label: '🥦 Pure Veg' },
  { id: 'under_50k', label: '💰 Under ₹50K' },
  { id: 'rating_45', label: '⭐ 4.5+ Rating' },
  { id: 'near_me', label: '📍 Near Me (GPS)' },
  { id: 'ac_hall', label: '❄️ Central AC' },
  { id: 'valet', label: '🅿️ Valet Parking' },
  { id: 'packages_only', label: '🎁 Combos Only' },
];

const formatDisplayPrice = (priceVal: any, unit?: string, isTicket?: boolean) => {
  // Never show fake/hardcoded fallback prices — only show real uploaded data
  if (priceVal === undefined || priceVal === null || priceVal === '' || priceVal === 0) return '';
  let formatted = '';
  if (typeof priceVal === 'number') {
    if (priceVal <= 0) return '';
    formatted = `₹${priceVal.toLocaleString('en-IN')}`;
  } else {
    const s = String(priceVal).trim();
    if (!s || s === '0') return '';
    formatted = s.startsWith('₹') ? s : `₹${s}`;
  }
  const resolvedUnit = unit || (isTicket ? 'pass' : 'package');
  return `${formatted} / ${resolvedUnit}`;
};

export default function ExploreTab() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    category?: string;
    celebration?: string;
    subCategory?: string;
    search?: string;
    priceRange?: string;
    sortBy?: 'featured' | 'price_low' | 'price_high' | 'rating';
    minRating?: string;
    city?: string;
    capacity?: string;
    amenities?: string;
  }>();

  const [selectedCelebrationTab, setSelectedCelebrationTab] = useState<string>('ALL');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [venues, setVenues] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [adminItems, setAdminItems] = useState<any[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Advanced Filters State
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const activeOccasionHierarchy = useMemo(() => {
    if (selectedCelebrationTab !== 'ALL') {
      return OCCASION_HIERARCHIES[selectedCelebrationTab] || null;
    }
    if (searchQuery.trim()) {
      return detectOccasion(searchQuery, '') || null;
    }
    return null;
  }, [selectedCelebrationTab, searchQuery]);

  const currentSubCategories: OccasionSubCategory[] = useMemo(() => {
    if (activeOccasionHierarchy) {
      return activeOccasionHierarchy.subCategories;
    }
    return DEFAULT_ALL_SUBCATEGORIES;
  }, [activeOccasionHierarchy]);

  const selectedSubCategoryItem = useMemo(() => {
    if (selectedSubCategory === 'ALL') return null;
    return currentSubCategories.find((s) => s.id === selectedSubCategory) || null;
  }, [selectedSubCategory, currentSubCategories]);

  const handleSelectSubCategory = (sub: OccasionSubCategory) => {
    setSelectedSubCategory(sub.id);
    router.push({
      pathname: '/subcategory-items',
      params: {
        celebration: selectedCelebrationTab,
        subCategory: sub.id,
        subCategoryLabel: sub.label,
        subCategoryIcon: sub.icon,
        subCategoryTagline: sub.tagline || '',
        categoryKey: sub.categoryKey,
      },
    });
  };

  // Backward compatibility alias for any existing reference
  const activeCategory = selectedCelebrationTab === 'ALL' ? 'All' : (activeOccasionHierarchy?.title || selectedCelebrationTab);

  // Modals
  const [checkoutItem, setCheckoutItem] = useState<any>(null);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isWalletOpen, setWalletOpen] = useState(false);

  useEffect(() => {
    const incomingCeleb = params.celebration || params.category;
    if (incomingCeleb) {
      const resolved = resolveCelebrationTab(incomingCeleb);
      setSelectedCelebrationTab(resolved);
      if (params.subCategory) {
        setSelectedSubCategory(params.subCategory);
      } else if (resolved === 'ALL') {
        const c = incomingCeleb.trim().toLowerCase();
        if (c.includes('photo') || c.includes('cinema') || c.includes('drone') || c.includes('shoot')) {
          setSelectedSubCategory('all-photo');
        } else if (c.includes('decor') || c.includes('floral') || c.includes('mandap') || c.includes('stage')) {
          setSelectedSubCategory('all-decor');
        } else if (c.includes('dj') || c.includes('sound') || c.includes('music') || c.includes('dhol')) {
          setSelectedSubCategory('all-dj');
        } else if (c.includes('makeup') || c.includes('bridal') || c.includes('makeover') || c.includes('beauty')) {
          setSelectedSubCategory('all-makeup');
        } else if (c.includes('mehndi') || c.includes('henna')) {
          setSelectedSubCategory('all-mehndi');
        } else if (c.includes('pandit') || c.includes('priest') || c.includes('puja') || c.includes('vedic') || c.includes('katha')) {
          setSelectedSubCategory('all-pandit');
        } else if (c.includes('package') || c.includes('combo')) {
          setSelectedSubCategory('all-packages');
        } else {
          setSelectedSubCategory('ALL');
        }
      } else {
        setSelectedSubCategory('ALL');
      }
      if (!params.search) setSearchQuery('');
    }
    if (params.search) {
      setSearchQuery(params.search);
    }
    // Hydrate advanced filter state from route params
    if (params.priceRange || params.sortBy || params.minRating || params.city || params.capacity || params.amenities) {
      setFilters((prev) => ({
        ...prev,
        category: params.category || prev.category,
        priceRange: params.priceRange || prev.priceRange,
        sortBy: (params.sortBy as any) || prev.sortBy,
        minRating: params.minRating ? parseFloat(params.minRating) : prev.minRating,
        city: params.city || prev.city,
        capacity: params.capacity || prev.capacity,
        amenities: params.amenities ? params.amenities.split(',') : prev.amenities,
      }));
    }
  }, [
    params.celebration,
    params.category,
    params.subCategory,
    params.search,
    params.priceRange,
    params.sortBy,
    params.minRating,
    params.city,
    params.capacity,
    params.amenities,
  ]);

  const loadData = () => {
    Promise.all([
      getVenues(),
      getPackages(),
      getAdminCustomSections(),
      getAdminCustomCategories(),
      getCategories(),
    ])
      .then(([vList, pList, secList, adminCats, apiCats]) => {
        setVenues(vList);
        setPackages(pList);

        // Build dynamic categories list from admin panel + backend with strict deduplication
        const seenCatIds = new Set<string>();
        const seenCatTypes = new Set<string>();
        const dynamicCats: DbCategory[] = [];

        (adminCats || []).forEach((c: any) => {
          const normType = (c.name || '').trim().toLowerCase();
          const cId = c.id || `admin_cat_${normType}`;
          if (normType && !seenCatTypes.has(normType)) {
            seenCatIds.add(cId);
            seenCatTypes.add(normType);
            const itemCount = Array.isArray(c.items) ? c.items.length : 0;
            dynamicCats.push({
              id: cId,
              type: c.name,
              title: c.name,
              count: itemCount > 0 ? `${itemCount} Options` : '',
              image: c.image || '',
              size: 'large',
            });
          }
        });

        (apiCats || []).forEach((c: any) => {
          const normType = (c.type || c.name || '').trim().toLowerCase();
          const cId = c.id || `api_cat_${normType}`;
          if (normType && !seenCatTypes.has(normType)) {
            seenCatIds.add(cId);
            seenCatTypes.add(normType);
            dynamicCats.push(c);
          }
        });
        setCategories(dynamicCats);

        // Build flattened items from custom sections and categories
        const secItems = (secList || []).flatMap((s: any) =>
          (s.items || []).map((it: any) => ({
            ...it,
            sectionTitle: s.title,
            type: it.type || it.itemType || s.title,
          }))
        );
        const catItems = (adminCats || []).flatMap((c: any) =>
          (c.items || []).map((it: any) => ({
            ...it,
            sectionTitle: c.name,
            type: it.type || it.itemType || c.name,
          }))
        );

        const seenIds = new Set<string>();
        const combinedAdmin: any[] = [];
        [...secItems, ...catItems].forEach((it: any) => {
          if (it.id && !seenIds.has(it.id)) {
            seenIds.add(it.id);
            combinedAdmin.push(it);
          }
        });

        setAdminItems(combinedAdmin);
      })
      .catch(console.warn);
  };

  useEffect(() => {
    loadData();

    // Load initial favorites from RoomDatabase
    RoomDatabase.getFavorites().then((favs) => {
      setLikedIds(favs.map((f: any) => f.id));
    }).catch(() => {});

    // Load saved user GPS coordinates for authentic distance calculation
    RoomDatabase.getUserCoords().then((coords) => {
      if (coords) setUserCoords(coords);
    }).catch(() => {});

    // Listen to live OTA admin uploads
    const unsubOta = OtaSync.subscribe(() => {
      loadData();
    });

    // Android hardware back handler: navigate to Home
    const onBackPress = () => {
      router.replace('/(tabs)');
      return true;
    };
    const backSub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => {
      backSub.remove();
      unsubOta();
    };
  }, []);

  const handleToggleQuickFilter = (pillId: string) => {
    setFilters((prev) => {
      if (pillId === 'pure_veg') {
        const has = prev.amenities.includes('Pure Veg Kitchen');
        return {
          ...prev,
          amenities: has ? prev.amenities.filter((a) => a !== 'Pure Veg Kitchen') : [...prev.amenities, 'Pure Veg Kitchen'],
        };
      }
      if (pillId === 'under_50k') {
        return { ...prev, priceRange: prev.priceRange === 'under_50k' ? 'all' : 'under_50k' };
      }
      if (pillId === 'rating_45') {
        return { ...prev, minRating: prev.minRating >= 4.5 ? 0 : 4.5 };
      }
      if (pillId === 'near_me') {
        return { ...prev, sortBy: prev.sortBy === 'distance_near' ? 'featured' : 'distance_near' };
      }
      if (pillId === 'ac_hall') {
        const has = prev.amenities.includes('Central Air Conditioned');
        return {
          ...prev,
          amenities: has ? prev.amenities.filter((a) => a !== 'Central Air Conditioned') : [...prev.amenities, 'Central Air Conditioned'],
        };
      }
      if (pillId === 'valet') {
        const has = prev.amenities.includes('Valet Parking');
        return {
          ...prev,
          amenities: has ? prev.amenities.filter((a) => a !== 'Valet Parking') : [...prev.amenities, 'Valet Parking'],
        };
      }
      if (pillId === 'packages_only') {
        return { ...prev, category: prev.category === 'Packages' ? 'All' : 'Packages' };
      }
      return prev;
    });
  };

  const toggleLike = async (item: any) => {
    try {
      MLRecommendation.recordInteraction(item, 'favorite');
    } catch {}
    try {
      const isNowFav = await RoomDatabase.toggleFavorite(item);
      setLikedIds((prev) => (isNowFav ? [...prev, item.id] : prev.filter((i) => i !== item.id)));
    } catch {
      setLikedIds((prev) => (prev.includes(item.id) ? prev.filter((i) => i !== item.id) : [...prev, item.id]));
    }
  };

  const handleOpenDetail = (item: any) => {
    try {
      MLRecommendation.recordInteraction(item, 'view');
    } catch {}
    router.push({
      pathname: '/item-detail',
      params: {
        id: item.id,
        title: item.title || item.name || '',
        subtitle: item.subtitle || '',
        location: item.location || item.city || '',
        latitude: String(item.latitude || ''),
        longitude: String(item.longitude || ''),
        mapUrl: item.mapUrl || '',
        price: String(item.price || ''),
        image: resolvePhotoUri(item.image || item.imageUrl || item.images),
        itemType: item.itemType || (item.type?.toLowerCase().includes('ticket') ? 'TICKET' : 'BOOKING'),
        category: item.category || item.type || item.cornerTag || item.tag || '',
        cornerTag: item.cornerTag || item.tag || '',
        rating: String(item.rating || 4.9),
        description: item.description || '',
        capacity: String(item.capacity || item.maxGuests || ''),
        minGuests: String(item.minGuests || ''),
        maxGuests: String(item.maxGuests || item.capacity || ''),
        pricePerPlateVeg: String(item.pricePerPlateVeg || item.pricePerPlate || ''),
        pricePerPlateNonVeg: String(item.pricePerPlateNonVeg || ''),
        baseHallPrice: String(item.baseHallPrice || ''),
        pricePerGuest: String(item.pricePerGuest || ''),
        celebration: selectedCelebrationTab !== 'ALL' ? selectedCelebrationTab : undefined,
        supportedCelebrations: item.supportedCelebrations ? JSON.stringify(item.supportedCelebrations) : undefined,
        addOnServices: item.addOnServices ? JSON.stringify(item.addOnServices) : undefined,
        celebrationPricing: item.celebrationPricing ? JSON.stringify(item.celebrationPricing) : undefined,
        amenitiesPolicy: item.amenitiesPolicy ? JSON.stringify(item.amenitiesPolicy) : undefined,
      },
    });
  };

  const handleBookNow = async (item: any) => {
    try {
      MLRecommendation.recordInteraction(item, 'book');
    } catch {}
    const authed = await RoomDatabase.isAuthenticated();
    if (!authed) {
      Alert.alert(
        'Login Required 🔐',
        'Please log in or create an account to book your celebration pass and receive your digital ticket.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Log In Now',
            onPress: () => router.push('/login'),
          },
        ]
      );
      return;
    }
    setCheckoutItem(item);
  };

  // Parse numerical price from string like "₹1.2L" or "₹45,000"
  const parsePrice = (priceStr: string | number): number => {
    if (!priceStr) return 0;
    if (typeof priceStr === 'number') return priceStr;
    const clean = String(priceStr).toUpperCase();
    if (clean.includes('L')) {
      const num = parseFloat(clean.replace(/[^\d.]/g, ''));
      return num * 100000;
    }
    return parseFloat(clean.replace(/[^\d.]/g, '')) || 0;
  };

  // Filtered Listings based on 2-tier celebration architecture & advanced multi-criteria engine
  const filteredItems = useMemo(() => {
    const combined = [...venues, ...packages, ...adminItems];

    return combined.filter((item) => {
      // 1. Primary Celebration Filter
      if (selectedCelebrationTab !== 'ALL') {
        const hierarchy = OCCASION_HIERARCHIES[selectedCelebrationTab];
        const tabIdLower = selectedCelebrationTab.toLowerCase();
        const tabAliases = (hierarchy?.aliases || []).map((a) => a.toLowerCase());

        const itemCat = String(item.category || '').toLowerCase();
        const itemType = String(item.type || item.itemType || '').toLowerCase();
        const itemTitle = String(item.title || item.name || '').toLowerCase();
        const itemSection = String(item.sectionTitle || '').toLowerCase();
        const itemTags = (item.tags || []).map((t: string) => String(t).toLowerCase()).join(' ');
        const itemDesc = String(item.description || '').toLowerCase();
        const itemCelebs = Array.isArray(item.supportedCelebrations)
          ? item.supportedCelebrations.map((c: string) => String(c).toLowerCase().replace(/_/g, ' ')).join(' ')
          : '';

        const haystack = `${itemCat} ${itemType} ${itemTitle} ${itemSection} ${itemTags} ${itemDesc} ${itemCelebs}`;

        let matchesCelebration = false;
        if (
          itemCelebs.includes(tabIdLower) ||
          tabAliases.some((alias) => itemCelebs.includes(alias)) ||
          haystack.includes(tabIdLower) ||
          tabAliases.some((alias) => haystack.includes(alias))
        ) {
          matchesCelebration = true;
        }

        if (selectedCelebrationTab === 'RESTAURANT') {
          matchesCelebration =
            matchesCelebration ||
            itemCat.includes('restro') ||
            itemCat.includes('restaurant') ||
            itemCat.includes('cafe') ||
            itemCat.includes('dining') ||
            itemType.includes('restaurant') ||
            itemType.includes('restro') ||
            itemType.includes('cafe') ||
            itemTitle.includes('restro') ||
            itemTitle.includes('restaurant') ||
            itemTitle.includes('cafe') ||
            itemTitle.includes('dining') ||
            itemTitle.includes('hotel');
        } else if (selectedCelebrationTab === 'CATERING') {
          matchesCelebration =
            matchesCelebration ||
            itemCat.includes('cater') ||
            itemType.includes('cater') ||
            itemTitle.includes('catering') ||
            itemTitle.includes('buffet') ||
            Boolean(item.pricePerPlateVeg) ||
            itemTags.includes('catering') ||
            itemTags.includes('food');
        } else if (selectedCelebrationTab === 'VENUE') {
          matchesCelebration =
            matchesCelebration ||
            itemCat.includes('venue') ||
            itemType.includes('venue') ||
            itemTitle.includes('banquet') ||
            itemTitle.includes('hall') ||
            itemTitle.includes('palace') ||
            itemTitle.includes('resort') ||
            itemTitle.includes('lawn');
        }

        if (!matchesCelebration) return false;
      }

      // 2. Celebration Sub-Category Service Filter
      if (selectedSubCategory !== 'ALL') {
        const sub = currentSubCategories.find((s) => s.id === selectedSubCategory);
        if (sub && sub.categoryKey !== 'ALL') {
          const lCat = String(item.category || item.type || '').toUpperCase();
          const lTitle = String(item.title || item.name || '').toLowerCase();
          const lType = String(item.itemType || item.type || '').toUpperCase();
          const lSection = String(item.sectionTitle || '').toLowerCase();
          const lTags = (item.tags || []).map((t: string) => String(t).toLowerCase()).join(' ');
          const fullText = `${lCat} ${lTitle} ${lType} ${lSection} ${lTags}`.toLowerCase();
          const key = sub.categoryKey;
          let matchesSub = false;

          let p: any = item.amenitiesPolicy;
          if (typeof p === 'string') {
            try { p = JSON.parse(p); } catch { p = {}; }
          }
          p = p || {};

          if (key === 'VENUE') {
            matchesSub =
              lCat.includes('VENUE') ||
              lCat.includes('HALL') ||
              lCat.includes('PALACE') ||
              lCat.includes('LAWN') ||
              lCat.includes('RESORT') ||
              lCat.includes('HAVELI') ||
              lTitle.includes('banquet') ||
              lTitle.includes('hall') ||
              lTitle.includes('palace') ||
              lTitle.includes('resort') ||
              lTitle.includes('lawn') ||
              p.parkingCapacityCars !== undefined ||
              p.valetAvailable !== undefined;
          } else if (key === 'RESTAURANT') {
            matchesSub =
              lCat.includes('RESTRO') ||
              lCat.includes('RESTAURANT') ||
              lCat.includes('CAFE') ||
              lCat.includes('LOUNGE') ||
              lCat.includes('DINING') ||
              lTitle.includes('restro') ||
              lTitle.includes('restaurant') ||
              lTitle.includes('cafe') ||
              lTitle.includes('lounge') ||
              lTitle.includes('bistro') ||
              lTitle.includes('dining') ||
              p.restroSeatingCapacity !== undefined ||
              p.restroMinBill !== undefined;
          } else if (key === 'CATERING') {
            matchesSub =
              lCat.includes('CATER') ||
              lTitle.includes('catering') ||
              lTitle.includes('buffet') ||
              lTitle.includes('cake') ||
              lTitle.includes('food') ||
              Boolean(item.pricePerPlateVeg) ||
              p.cuisines !== undefined ||
              p.minDiningGuests !== undefined;
          } else if (key === 'PHOTOGRAPHY') {
            matchesSub =
              lCat.includes('PHOTO') ||
              lCat.includes('CINEMA') ||
              lTitle.includes('photo') ||
              lTitle.includes('shoot') ||
              lTitle.includes('cinema') ||
              p.teamSizePhoto !== undefined ||
              p.deliverablesPhoto !== undefined;
          } else if (key === 'DJ_MUSIC') {
            matchesSub =
              lCat.includes('DJ') ||
              lCat.includes('MUSIC') ||
              lCat.includes('SOUND') ||
              lTitle.includes('dj') ||
              lTitle.includes('dhol') ||
              lTitle.includes('music') ||
              lTitle.includes('sound') ||
              p.soundSetupTier !== undefined ||
              p.eventHoursDJ !== undefined;
          } else if (key === 'DECORATION') {
            matchesSub =
              lCat.includes('DECOR') ||
              lTitle.includes('decor') ||
              lTitle.includes('floral') ||
              lTitle.includes('balloon') ||
              p.floralType !== undefined ||
              p.stageDimensions !== undefined;
          } else if (key === 'MAKEUP') {
            matchesSub =
              lCat.includes('MAKEUP') ||
              lTitle.includes('makeup') ||
              lTitle.includes('bridal') ||
              p.makeupTechnique !== undefined ||
              p.isDoorstepAvailable !== undefined;
          } else if (key === 'MEHNDI') {
            matchesSub =
              lCat.includes('MEHNDI') ||
              lCat.includes('HENNA') ||
              lTitle.includes('mehndi') ||
              lTitle.includes('henna');
          } else if (key === 'PRIEST_PANDIT') {
            matchesSub =
              lCat.includes('PANDIT') ||
              lCat.includes('PRIEST') ||
              lTitle.includes('pandit') ||
              lTitle.includes('puja') ||
              p.supportedCeremonies !== undefined ||
              p.hawanSamagriIncluded !== undefined;
          } else if (key === 'CHOREOGRAPHY') {
            matchesSub =
              lCat.includes('CHOREO') ||
              lTitle.includes('dance') ||
              lTitle.includes('choreo');
          } else if (key === 'ENTERTAINER') {
            matchesSub =
              lCat.includes('ENTERTAIN') ||
              lTitle.includes('magic') ||
              lTitle.includes('mascot') ||
              lTitle.includes('tattoo') ||
              lTitle.includes('anchor') ||
              lTitle.includes('emcee');
          } else if (key === 'PACKAGE') {
            matchesSub =
              lCat.includes('PACKAGE') ||
              lType.includes('PACKAGE') ||
              lTitle.includes('package') ||
              lTitle.includes('combo') ||
              lTitle.includes('planner');
          }

          if (!matchesSub && sub.matchKeywords && sub.matchKeywords.length > 0) {
            matchesSub = sub.matchKeywords.some((kw) => fullText.includes(kw.toLowerCase()));
          }

          if (!matchesSub) return false;
        }
      }

      // 3. Advanced Multi-Keyword / NLP Search Matcher
      if (searchQuery.trim()) {
        const queryTokens = searchQuery
          .toLowerCase()
          .replace(/[^\w\s]/gi, ' ')
          .split(/\s+/)
          .filter(Boolean);

        const haystack = [
          item.title,
          item.name,
          item.subtitle,
          item.location,
          item.city,
          item.type,
          item.itemType,
          item.cornerTag,
          item.sectionTitle,
          item.description,
          ...(item.tags || []),
          ...(item.features || []),
          ...(item.amenities || []),
          ...(Array.isArray(item.supportedCelebrations) ? item.supportedCelebrations : []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        const hasMatch = queryTokens.some((tok) => haystack.includes(tok));
        if (!hasMatch) return false;
      }

      // 4. Price Range Filter
      const priceVal = parsePrice(item.price);
      if (filters.priceRange === 'under_50k' && priceVal > 50000) return false;
      if (filters.priceRange === '50k_150k' && (priceVal < 50000 || priceVal > 150000)) return false;
      if (filters.priceRange === '150k_300k' && (priceVal < 150000 || priceVal > 300000)) return false;
      if (filters.priceRange === 'above_300k' && priceVal < 300000) return false;
      if (filters.minPrice !== undefined && priceVal < filters.minPrice) return false;
      if (filters.maxPrice !== undefined && priceVal > filters.maxPrice) return false;

      // 5. Rating Filter
      if (filters.minRating > 0 && (item.rating || 0) < filters.minRating) return false;

      // 6. City / Location Filter
      if (filters.city !== 'All') {
        const targetCity = filters.city.toLowerCase().trim();
        const itemLoc = `${item.location || ''} ${item.city || ''} ${item.title || ''}`.toLowerCase();
        if (!itemLoc.includes(targetCity)) return false;
      }

      // 7. Amenities & Specifications Filter
      if (filters.amenities.length > 0) {
        const itemTags = (item.tags || []).map((t: string) => String(t).toLowerCase());
        const titleAndDesc = `${item.title || ''} ${item.name || ''} ${item.description || ''} ${item.type || ''}`.toLowerCase();
        let p: any = item.amenitiesPolicy;
        if (typeof p === 'string') {
          try { p = JSON.parse(p); } catch { p = {}; }
        }
        p = p || {};

        const matchesAll = filters.amenities.every((am) => {
          const q = am.toLowerCase();
          if (itemTags.some((tag: string) => tag.includes(q.slice(0, 4)))) return true;
          if (titleAndDesc.includes(q.slice(0, 6))) return true;

          if (q.includes('valet') && (p.valetAvailable || p.hasValetParking || String(p.parkingType || '').toLowerCase().includes('valet'))) return true;
          if ((q.includes('ac') || q.includes('air condition')) && (p.centralAc === true || p.hasAc === true || p.bridalRoomWithAC === true)) return true;
          if (q.includes('bridal') && (p.bridalRoomsCount > 0 || p.bridalRoomWithAC)) return true;
          if (q.includes('lawn') && (p.setupTypes || []).some((s: string) => String(s).toLowerCase().includes('lawn'))) return true;
          if (q.includes('drone') && p.deliverablesPhoto?.hasDrone) return true;
          if (q.includes('teaser') && p.deliverablesPhoto?.has4kTeaser) return true;
          if (q.includes('album') && (p.deliverablesPhoto?.albumPages > 0 || p.deliverablesPhoto?.hasAlbum)) return true;
          if (q.includes('candid') && p.deliverablesPhoto?.hasCandid) return true;
          if (q.includes('pyro') && p.specialFxRates?.coldPyroPrice) return true;
          if ((q.includes('fog') || q.includes('dry ice')) && p.specialFxRates?.dryIcePrice) return true;
          if (q.includes('sound') && p.soundSetupTier) return true;
          if (q.includes('dance floor') && p.specialFxRates?.ledFloorPrice) return true;
          if (q.includes('tandoor') && (p.setupTypes || []).some((s: string) => String(s).toLowerCase().includes('tandoor'))) return true;
          if (q.includes('buffet') && (p.setupTypes || []).some((s: string) => String(s).toLowerCase().includes('buffet'))) return true;
          if (q.includes('pure veg') && (p.isPureVegOnly || titleAndDesc.includes('pure veg'))) return true;
          if (q.includes('flower') && p.floralType) return true;
          if (q.includes('neon') && (p.hasCustomNeonSign || p.customNeonText)) return true;
          if (q.includes('doorstep') && p.isDoorstepAvailable) return true;
          if (q.includes('hawan') && (p.hawanSamagriIncluded || p.hawanSamagriPrice)) return true;

          return false;
        });

        if (!matchesAll) return false;
      }

      // 8. Celebration / Occasion Type Filter
      if (filters.celebrationType && filters.celebrationType !== 'all') {
        const targetCeleb = filters.celebrationType.toLowerCase();
        const supported = (item.supportedCelebrations || []).map((c: string) => String(c).toLowerCase());
        const itemText = `${item.title || ''} ${item.name || ''} ${item.type || ''} ${(item.tags || []).join(' ')} ${item.description || ''}`.toLowerCase();

        let matchesCeleb = supported.includes(targetCeleb) || supported.some((s: string) => s.includes(targetCeleb) || targetCeleb.includes(s));
        if (!matchesCeleb) {
          if (targetCeleb.includes('wedding')) {
            matchesCeleb = itemText.includes('wedding') || itemText.includes('mandap') || itemText.includes('vivah') || itemText.includes('bridal');
          } else if (targetCeleb.includes('birthday')) {
            matchesCeleb = itemText.includes('birthday') || itemText.includes('party') || itemText.includes('balloon');
          } else if (targetCeleb.includes('haldi') || targetCeleb.includes('sangeet')) {
            matchesCeleb = itemText.includes('haldi') || itemText.includes('sangeet') || itemText.includes('mehendi');
          } else if (targetCeleb.includes('bachelor')) {
            matchesCeleb = itemText.includes('bachelor') || itemText.includes('bachelorette') || itemText.includes('night') || itemText.includes('party');
          } else if (targetCeleb.includes('kitty')) {
            matchesCeleb = itemText.includes('kitty') || itemText.includes('cafe') || itemText.includes('lounge');
          } else if (targetCeleb.includes('pool')) {
            matchesCeleb = itemText.includes('pool') || itemText.includes('villa') || itemText.includes('resort');
          } else if (targetCeleb.includes('romantic') || targetCeleb.includes('date')) {
            matchesCeleb = itemText.includes('romantic') || itemText.includes('date') || itemText.includes('proposal') || itemText.includes('couple');
          } else if (targetCeleb.includes('baby') || targetCeleb.includes('naming')) {
            matchesCeleb = itemText.includes('baby') || itemText.includes('shower') || itemText.includes('naming') || itemText.includes('cradle');
          } else if (targetCeleb.includes('office') || targetCeleb.includes('corporate')) {
            matchesCeleb = itemText.includes('corporate') || itemText.includes('office') || itemText.includes('conference');
          } else if (targetCeleb.includes('cocktail') || targetCeleb.includes('party')) {
            matchesCeleb = itemText.includes('cocktail') || itemText.includes('dj') || itemText.includes('night') || itemText.includes('club');
          } else if (targetCeleb.includes('festive') || targetCeleb.includes('puja')) {
            matchesCeleb = itemText.includes('festive') || itemText.includes('puja') || itemText.includes('havan') || itemText.includes('katha') || itemText.includes('dandiya');
          } else if (targetCeleb.includes('reunion') || targetCeleb.includes('farewell')) {
            matchesCeleb = itemText.includes('reunion') || itemText.includes('farewell') || itemText.includes('alumni');
          } else if (targetCeleb.includes('anniversary')) {
            matchesCeleb = itemText.includes('anniversary') || itemText.includes('romance');
          }
        }
        if (!matchesCeleb) return false;
      }

      // 9. Per-Person / Catering Budget Filter
      if (filters.perPersonBudget && filters.perPersonBudget !== 'all') {
        const plateRate = item.pricePerPlateVeg || item.pricePerPlate || parsePrice(item.price);
        if (filters.perPersonBudget === 'under_500' && plateRate > 500) return false;
        if (filters.perPersonBudget === '500_1000' && (plateRate < 500 || plateRate > 1000)) return false;
        if (filters.perPersonBudget === '1000_2000' && (plateRate < 1000 || plateRate > 2000)) return false;
        if (filters.perPersonBudget === 'above_2000' && plateRate < 2000) return false;
      }

      // 10. Capacity Filter
      if (filters.capacity && filters.capacity !== 'all') {
        const cap = item.capacity || item.maxGuests || 200;
        if (filters.capacity === 'small' && cap > 100) return false;
        if (filters.capacity === 'medium' && (cap < 100 || cap > 300)) return false;
        if (filters.capacity === 'large' && (cap < 300 || cap > 800)) return false;
        if (filters.capacity === 'mega' && cap < 800) return false;
      }

      // 11. Modal Sub-Category Filter
      if (filters.subCategory && filters.subCategory !== 'all') {
        const subTarget = filters.subCategory.toLowerCase().trim();
        const itemSubHay = `${item.subCategory || ''} ${item.title || ''} ${item.name || ''} ${(item.tags || []).join(' ')} ${item.description || ''} ${item.category || ''}`.toLowerCase();
        const words = subTarget.split(/\s+/).filter((w) => w.length > 2);
        const matchesSubModal = itemSubHay.includes(subTarget) || (words.length > 0 && words.some((w) => itemSubHay.includes(w)));
        if (!matchesSubModal) return false;
      }

      // 12. Discovery Tags Filter
      if (filters.tags && filters.tags.length > 0) {
        const tagHaystack = [
          item.subCategory,
          item.title,
          item.name,
          item.description,
          item.category,
          ...(item.tags || []),
          ...(item.features || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        const hasAllTags = filters.tags.every((t) => tagHaystack.includes(t.toLowerCase()));
        if (!hasAllTags) return false;
      }

      // 13. Verified & 20% Token Eligible Filters
      if (filters.verifiedOnly && item.partner && item.partner.isVerified === false) return false;
      if (filters.tokenAvailableOnly && (item.itemType === 'TICKET' || parsePrice(item.price) <= 1500)) return false;

      return true;
    }).sort((a, b) => {
      if (filters.sortBy === 'price_low') return parsePrice(a.price) - parsePrice(b.price);
      if (filters.sortBy === 'price_high') return parsePrice(b.price) - parsePrice(a.price);
      if (filters.sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      if (filters.sortBy === 'distance_near' && userCoords) {
        const distA = (a.latitude && a.longitude)
          ? calculateDistanceKm(userCoords.latitude, userCoords.longitude, a.latitude, a.longitude)
          : Infinity;
        const distB = (b.latitude && b.longitude)
          ? calculateDistanceKm(userCoords.latitude, userCoords.longitude, b.latitude, b.longitude)
          : Infinity;
        return distA - distB;
      }
      return 0; // Default featured
    });
  }, [venues, packages, adminItems, selectedCelebrationTab, selectedSubCategory, currentSubCategories, searchQuery, filters, userCoords]);

  const activeFilterCount =
    (selectedCelebrationTab !== 'ALL' ? 1 : 0) +
    (selectedSubCategory !== 'ALL' ? 1 : 0) +
    (filters.sortBy !== 'featured' ? 1 : 0) +
    (filters.priceRange !== 'all' ? 1 : 0) +
    (filters.minPrice !== undefined ? 1 : 0) +
    (filters.maxPrice !== undefined ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.city !== 'All' ? 1 : 0) +
    (filters.capacity !== 'all' ? 1 : 0) +
    (filters.subCategory && filters.subCategory !== 'all' ? 1 : 0) +
    (filters.celebrationType && filters.celebrationType !== 'all' ? 1 : 0) +
    (filters.perPersonBudget && filters.perPersonBudget !== 'all' ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0) +
    (filters.tokenAvailableOnly ? 1 : 0) +
    (filters.tags || []).length +
    filters.amenities.length;

  const topHeaderPadding = Math.max(insets.top, 14);
  const bottomScrollPadding = 90 + Math.max(insets.bottom, 24);

  return (
    <SwipeTabContainer currentTab="explore">
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Top Header matching exact theme */}
      <View style={[styles.header, { paddingTop: topHeaderPadding }]}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setSidebarOpen(true)}
          activeOpacity={0.8}
        >
          <Menu size={20} color="#334155" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.brandTitle}>happylokam</Text>
        </View>

        <TouchableOpacity
          style={styles.avatarBorder}
          onPress={() => setSidebarOpen(true)}
          activeOpacity={0.8}
        >
          <View style={{ width: '100%', height: '100%', backgroundColor: '#fff1f2', alignItems: 'center', justifyContent: 'center' }}>
            <User size={18} color="#e11d48" />
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomScrollPadding }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Title, Search & Filter Trigger */}
        <View style={styles.searchSection}>
          <View style={styles.titleRow}>
            <View>
              <Text style={styles.pageTitle}>Explore</Text>
              <Text style={styles.pageSub}>Find verified venues, decorators & artists</Text>
            </View>

            {/* Advanced Filters Button */}
            <TouchableOpacity
              style={[styles.advancedFilterTrigger, activeFilterCount > 0 && styles.advancedFilterTriggerActive]}
              onPress={() => setIsFilterModalOpen(true)}
              activeOpacity={0.85}
            >
              <SlidersHorizontal size={16} color={activeFilterCount > 0 ? '#ffffff' : '#e11d48'} />
              <Text style={[styles.advancedFilterTriggerText, activeFilterCount > 0 && styles.advancedFilterTriggerTextActive]}>
                Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Search Box */}
          <View style={styles.searchBox}>
            <Search size={18} color="#94a3b8" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search venues, decorators, cities, packages..."
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
                <X size={16} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Quick Trending Searches */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.trendingRow}
          >
            {TRENDING_SEARCH_PROMPTS.map((tp) => {
              const active = searchQuery.toLowerCase() === tp.query.toLowerCase();
              return (
                <TouchableOpacity
                  key={tp.label}
                  style={[styles.trendingPill, active && styles.trendingPillActive]}
                  onPress={() => setSearchQuery(active ? '' : tp.query)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.trendingPillText, active && styles.trendingPillTextActive]}>
                    {tp.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Tier 1: Primary Celebration Categories */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
          >
            {PRIMARY_CELEBRATION_TABS.map((tab) => {
              const isActive = selectedCelebrationTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                  onPress={() => {
                    setSelectedCelebrationTab(tab.id);
                    setSelectedSubCategory('ALL');
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.filterChipEmoji}>{tab.icon}</Text>
                  <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Tier 2: Celebration Sub-Categories Box Grid */}
          <View style={styles.occasionSubSection}>
            <View style={styles.occasionSubHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, paddingRight: 8 }}>
                <Text style={{ fontSize: 18 }}>{activeOccasionHierarchy ? activeOccasionHierarchy.icon : '✨'}</Text>
                <Text style={styles.occasionSubTitle} numberOfLines={1}>
                  {activeOccasionHierarchy ? `${activeOccasionHierarchy.title} Services` : 'Celebration Services & Categories'}
                </Text>
              </View>
              <View style={styles.occasionBadgePill}>
                <Text style={styles.occasionBadgePillText}>
                  {activeOccasionHierarchy ? activeOccasionHierarchy.badgeTag : '✨ Verified Services'}
                </Text>
              </View>
            </View>

            {Boolean(activeOccasionHierarchy?.bannerSubtitle) && (
              <Text style={styles.occasionBannerSubtitle} numberOfLines={2}>
                {activeOccasionHierarchy?.bannerSubtitle}
              </Text>
            )}

            {/* Sub-Category Boxes: If a subcategory is selected, show only that one. Otherwise show 2-column grid. */}
            {selectedSubCategory !== 'ALL' && selectedSubCategoryItem ? (
              <View style={styles.selectedSingleSubcatContainer}>
                <TouchableOpacity
                  style={styles.selectedSingleSubcatCard}
                  onPress={() => handleSelectSubCategory(selectedSubCategoryItem)}
                  activeOpacity={0.88}
                >
                  <View style={styles.selectedSingleTop}>
                    <View style={styles.selectedSingleIconWrap}>
                      <Text style={{ fontSize: 24 }}>{selectedSubCategoryItem.icon}</Text>
                    </View>
                    <View style={{ flex: 1, paddingLeft: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.selectedSingleTitle}>{selectedSubCategoryItem.label}</Text>
                        <View style={styles.selectedSingleActiveBadge}>
                          <Check size={9} color="#ffffff" strokeWidth={3} />
                          <Text style={styles.selectedSingleActiveText}>Selected</Text>
                        </View>
                      </View>
                      <Text style={styles.selectedSingleTagline} numberOfLines={1}>
                        {selectedSubCategoryItem.tagline || 'Verified Services'}
                      </Text>
                    </View>
                    <View style={styles.viewItemsPill}>
                      <Text style={styles.viewItemsPillText}>View Items ›</Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.showAllSubcatsBtn}
                  onPress={() => setSelectedSubCategory('ALL')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.showAllSubcatsBtnText}>Show All Subcategories ({currentSubCategories.length})</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.subCategoryBoxesGrid}>
                {currentSubCategories.map((sub) => {
                  const isSelected =
                    selectedSubCategory === sub.id ||
                    (selectedSubCategory === 'ALL' && sub.categoryKey === 'ALL');
                  return (
                    <TouchableOpacity
                      key={sub.id}
                      style={[
                        styles.subCategoryBoxCard,
                        isSelected && styles.subCategoryBoxCardActive,
                      ]}
                      onPress={() => handleSelectSubCategory(sub)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.subCategoryBoxTop}>
                        <View style={[styles.subCategoryBoxIconWrap, isSelected && styles.subCategoryBoxIconWrapActive]}>
                          <Text style={styles.subCategoryBoxIconEmoji}>{sub.icon}</Text>
                        </View>
                        {isSelected ? (
                          <View style={styles.subCategoryBoxActivePill}>
                            <Check size={10} color="#ffffff" strokeWidth={3} />
                            <Text style={styles.subCategoryBoxActivePillText}>Active</Text>
                          </View>
                        ) : (
                          <View style={styles.subCategoryBoxPill}>
                            <Text style={styles.subCategoryBoxPillText}>Explore</Text>
                          </View>
                        )}
                      </View>

                      <Text
                        style={[styles.subCategoryBoxLabel, isSelected && styles.subCategoryBoxLabelActive]}
                        numberOfLines={2}
                      >
                        {sub.label}
                      </Text>

                      <Text style={styles.subCategoryBoxTagline} numberOfLines={1}>
                        {sub.tagline || 'Verified Services'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Quick Filter Horizontal Scroll Strip */}
          <View style={styles.quickFiltersContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickFiltersScroll}>
              {QUICK_FILTER_PILLS.map((pill) => {
                let isActive = false;
                if (pill.id === 'pure_veg') isActive = filters.amenities.includes('Pure Veg Kitchen');
                else if (pill.id === 'under_50k') isActive = filters.priceRange === 'under_50k';
                else if (pill.id === 'rating_45') isActive = filters.minRating >= 4.5;
                else if (pill.id === 'near_me') isActive = filters.sortBy === 'distance_near';
                else if (pill.id === 'ac_hall') isActive = filters.amenities.includes('Central Air Conditioned');
                else if (pill.id === 'valet') isActive = filters.amenities.includes('Valet Parking');
                else if (pill.id === 'packages_only') isActive = filters.category === 'Packages';

                return (
                  <TouchableOpacity
                    key={pill.id}
                    style={[styles.quickFilterChip, isActive && styles.quickFilterChipActive]}
                    onPress={() => handleToggleQuickFilter(pill.id)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.quickFilterChipText, isActive && styles.quickFilterChipTextActive]}>
                      {pill.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Quick Active Filter Pills Summary */}
          {activeFilterCount > 0 && (
            <View style={styles.activeSummaryRow}>
              <Text style={styles.summaryLabel}>Active Filters:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {selectedCelebrationTab !== 'ALL' && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => {
                      setSelectedCelebrationTab('ALL');
                      setSelectedSubCategory('ALL');
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>
                      🎉 {PRIMARY_CELEBRATION_TABS.find((t) => t.id === selectedCelebrationTab)?.label || selectedCelebrationTab} ✕
                    </Text>
                  </TouchableOpacity>
                )}
                {selectedSubCategory !== 'ALL' && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setSelectedSubCategory('ALL')}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>
                      ✨ {currentSubCategories.find((s) => s.id === selectedSubCategory)?.label || selectedSubCategory} ✕
                    </Text>
                  </TouchableOpacity>
                )}
                {filters.city !== 'All' && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, city: 'All' }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>📍 {filters.city} ✕</Text>
                  </TouchableOpacity>
                )}
                {filters.minRating > 0 && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, minRating: 0 }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>⭐ {filters.minRating}+ Stars ✕</Text>
                  </TouchableOpacity>
                )}
                {filters.priceRange !== 'all' && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, priceRange: 'all' }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>💰 {filters.priceRange.replace('_', ' ')} ✕</Text>
                  </TouchableOpacity>
                )}
                {((filters.minPrice || 0) > 0 || (filters.maxPrice || 500000) < 500000) && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, minPrice: 0, maxPrice: 500000 }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>
                      💸 ₹{(filters.minPrice || 0).toLocaleString()}–₹{(filters.maxPrice || 500000).toLocaleString()} ✕
                    </Text>
                  </TouchableOpacity>
                )}
                {filters.capacity && filters.capacity !== 'all' && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, capacity: 'all' }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>👥 {filters.capacity} guests ✕</Text>
                  </TouchableOpacity>
                )}
                {filters.perPersonBudget && filters.perPersonBudget !== 'all' && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, perPersonBudget: 'all' }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>🍽️ ₹{filters.perPersonBudget}/plate ✕</Text>
                  </TouchableOpacity>
                )}
                {filters.verifiedOnly && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, verifiedOnly: false }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>🛡️ Verified Only ✕</Text>
                  </TouchableOpacity>
                )}
                {filters.tokenAvailableOnly && (
                  <TouchableOpacity
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, tokenAvailableOnly: false }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>💳 20% Token Only ✕</Text>
                  </TouchableOpacity>
                )}
                {(filters.tags || []).map((tg) => (
                  <TouchableOpacity
                    key={tg}
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, tags: (p.tags || []).filter((x) => x !== tg) }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>#{tg} ✕</Text>
                  </TouchableOpacity>
                ))}
                {filters.amenities.map((am) => (
                  <TouchableOpacity
                    key={am}
                    style={styles.summaryPill}
                    onPress={() => setFilters((p) => ({ ...p, amenities: p.amenities.filter((x) => x !== am) }))}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.summaryPillText}>✨ {am} ✕</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  onPress={() => {
                    setFilters(DEFAULT_FILTERS);
                    setSelectedCelebrationTab('ALL');
                    setSelectedSubCategory('ALL');
                    setSearchQuery('');
                  }}
                  style={styles.clearAllBtn}
                >
                  <Text style={styles.clearAllBtnText}>Clear All</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          )}
        </View>

        {/* Bento Grid: Categories (When All or Search is Empty) */}
        {selectedCelebrationTab === 'ALL' && selectedSubCategory === 'ALL' && !searchQuery.trim() && activeFilterCount === 0 && (
          <View style={styles.gridContainer}>
            {categories.map((cat, idx) => {
              const isLarge = cat.size === 'large';
              return (
                <TouchableOpacity
                  key={`cat-${cat.id || ''}-${cat.type || ''}-${idx}`}
                  style={[styles.gridItem, isLarge ? styles.gridItemLarge : styles.gridItemSmall]}
                  onPress={() => {
                    const matched = resolveCelebrationTab(cat.type);
                    setSelectedCelebrationTab(matched);
                    setSelectedSubCategory('ALL');
                  }}
                  activeOpacity={0.9}
                >
                  {cat.image ? (
                    <Image source={{ uri: cat.image }} style={styles.gridImage} />
                  ) : (
                    <View style={[styles.gridImage, { backgroundColor: '#1e293b' }]} />
                  )}
                  <View style={styles.gridGradient} />
                  <View style={styles.gridContent}>
                    <Text style={styles.gridType}>{cat.type}</Text>
                    <Text style={styles.gridTitle} numberOfLines={1}>
                      {cat.title}
                    </Text>
                    {Boolean(cat.count) && <Text style={styles.gridCount}>{cat.count}</Text>}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Filtered Celebration Cards List / Grid */}
        <View style={styles.resultsContainer}>
          <View style={styles.resultsHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.resultsTitle}>
                {selectedCelebrationTab === 'ALL'
                  ? (selectedSubCategory !== 'ALL'
                      ? `${currentSubCategories.find((s) => s.id === selectedSubCategory)?.label || 'Curated'} Listings`
                      : 'Curated Listings')
                  : `${OCCASION_HIERARCHIES[selectedCelebrationTab]?.title || selectedCelebrationTab} Listings`}
              </Text>
              <Text style={styles.resultsCountBadge}>{filteredItems.length} options found</Text>
            </View>

            {/* View Mode Toggle: List / Grid */}
            <View style={styles.viewModeToggle}>
              <TouchableOpacity
                style={[styles.viewModeBtn, viewMode === 'list' && styles.viewModeBtnActive]}
                onPress={() => setViewMode('list')}
                activeOpacity={0.8}
              >
                <List size={16} color={viewMode === 'list' ? '#e11d48' : '#64748b'} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewModeBtn, viewMode === 'grid' && styles.viewModeBtnActive]}
                onPress={() => setViewMode('grid')}
                activeOpacity={0.8}
              >
                <LayoutGrid size={16} color={viewMode === 'grid' ? '#e11d48' : '#64748b'} />
              </TouchableOpacity>
            </View>
          </View>

          {filteredItems.length === 0 ? (
            <View style={styles.emptyResultsBox}>
              <SlidersHorizontal size={40} color="#cbd5e1" />
              <Text style={styles.emptyResultsTitle}>No Matching Celebrations Found</Text>
              <Text style={styles.emptyResultsSub}>Try one of these trending celebration themes:</Text>

              <View style={styles.emptyPromptRow}>
                <TouchableOpacity
                  style={styles.emptyPromptChip}
                  onPress={() => {
                    setSelectedCelebrationTab('WEDDING');
                    setSelectedSubCategory('ALL');
                    setFilters(DEFAULT_FILTERS);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emptyPromptChipText}>👑 Weddings</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.emptyPromptChip}
                  onPress={() => {
                    setSelectedCelebrationTab('BIRTHDAY');
                    setSelectedSubCategory('ALL');
                    setFilters(DEFAULT_FILTERS);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emptyPromptChipText}>🎂 Birthdays</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.emptyPromptChip}
                  onPress={() => {
                    setSelectedCelebrationTab('CATERING');
                    setSelectedSubCategory('ALL');
                    setFilters(DEFAULT_FILTERS);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emptyPromptChipText}>🍛 Catering Buffets</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.resetFiltersBtn}
                onPress={() => {
                  setFilters(DEFAULT_FILTERS);
                  setSelectedCelebrationTab('ALL');
                  setSelectedSubCategory('ALL');
                  setSearchQuery('');
                }}
              >
                <Text style={styles.resetFiltersBtnText}>Reset All Filters</Text>
              </TouchableOpacity>
            </View>
          ) : viewMode === 'grid' ? (
            <View style={styles.gridCardsWrap}>
              {filteredItems.map((item) => {
                const isLiked = likedIds.includes(item.id);
                const isTicket = item.itemType === 'TICKET' || (item.type?.toLowerCase().includes('ticket') || item.type?.toLowerCase().includes('pass'));
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.gridCelebrationCard}
                    onPress={() => handleOpenDetail(item)}
                    activeOpacity={0.9}
                  >
                    <View style={styles.gridCardCover}>
                      {(() => {
                        const gridPhoto = resolvePhotoUri(item.image || item.imageUrl || item.images);
                        return gridPhoto ? (
                          <Image source={{ uri: gridPhoto }} style={styles.gridCardImg} />
                        ) : (
                          <View style={[styles.gridCardImg as any, { backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' }]}>
                            <Sparkles size={20} color="#cbd5e1" />
                          </View>
                        );
                      })()}
                      <View style={styles.cardRatingPillMini}>
                        <Star size={9} color="#f59e0b" fill="#f59e0b" />
                        <Text style={styles.cardRatingTextMini}>{item.rating || 4.9}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.cardLikeBtnMini}
                        onPress={() => toggleLike(item)}
                        activeOpacity={0.8}
                      >
                        <Heart size={13} color={isLiked ? '#e11d48' : '#ffffff'} fill={isLiked ? '#e11d48' : 'transparent'} />
                      </TouchableOpacity>
                    </View>
                    <View style={styles.gridCardDetails}>
                      <Text style={styles.gridItemType} numberOfLines={1}>{item.type || 'Celebration'}</Text>
                      <Text style={styles.gridItemTitle} numberOfLines={1}>{item.title}</Text>
                      {Boolean(formatDisplayPrice(item.price, item.priceUnit, isTicket)) && (
                        <Text style={styles.gridItemPrice}>
                          {formatDisplayPrice(item.price, item.priceUnit, isTicket)}
                        </Text>
                      )}
                      {(Boolean(item.pricePerPlateVeg) || Boolean(item.pricePerPlateNonVeg)) && (
                        <Text style={styles.gridPlateRateText} numberOfLines={1}>
                          🥦 ₹{item.pricePerPlateVeg || item.pricePerPlateNonVeg}/plate
                        </Text>
                      )}
                      {(item.capacity || item.maxGuests) ? (
                        <Text style={styles.gridItemCap} numberOfLines={1}>👥 Up to {item.capacity || item.maxGuests}</Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.cardsGrid}>
              {filteredItems.map((item) => {
                const isLiked = likedIds.includes(item.id);
                const isTicket = item.itemType === 'TICKET' || (item.type?.toLowerCase().includes('ticket') || item.type?.toLowerCase().includes('pass'));
                const cornerTag = item.cornerTag || item.tag || item.badge;
                return (
                  <View key={item.id} style={styles.celebrationCard}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => handleOpenDetail(item)}
                      style={styles.cardCover}
                    >
                      {(() => {
                        const listPhoto = resolvePhotoUri(item.image || item.imageUrl || item.images);
                        return listPhoto ? (
                          <Image source={{ uri: listPhoto }} style={styles.cardImg} />
                        ) : (
                          <View style={[styles.cardImg as any, { backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' }]}>
                            <Sparkles size={28} color="#cbd5e1" />
                          </View>
                        );
                      })()}
                      <View style={styles.cardCoverOverlay} />

                      {/* Top Left Item Type Badge & Verified Badge */}
                      <View style={{ position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, zIndex: 10 }}>
                        <View style={styles.cardTypePill}>
                          {isTicket ? <Ticket size={11} color="#ffffff" /> : <Calendar size={11} color="#ffffff" />}
                          <Text style={styles.cardTypePillText}>{isTicket ? 'DIGITAL PASS' : 'RESERVATION'}</Text>
                        </View>
                        <View style={styles.cardVerifiedPillExplore}>
                          <ShieldCheck size={10} color="#059669" />
                          <Text style={styles.cardVerifiedTextExplore}>Verified</Text>
                        </View>
                      </View>

                      {/* Top Right Corner Tag */}
                      {Boolean(cornerTag) && (
                        <View style={styles.cardCornerTagPill}>
                          <Sparkles size={10} color="#ffffff" />
                          <Text style={styles.cardCornerTagText}>{cornerTag}</Text>
                        </View>
                      )}

                      {/* Wishlist Button */}
                      <TouchableOpacity
                        style={styles.cardLikeBtn}
                        onPress={() => toggleLike(item)}
                        activeOpacity={0.8}
                      >
                        <Heart
                          size={15}
                          color={isLiked ? '#e11d48' : '#ffffff'}
                          fill={isLiked ? '#e11d48' : 'transparent'}
                        />
                      </TouchableOpacity>

                      {/* Rating Badge */}
                      <View style={styles.cardRatingPill}>
                        <Star size={11} color="#f59e0b" fill="#f59e0b" style={{ marginRight: 3 }} />
                        <Text style={styles.cardRatingText}>{item.rating || 4.9}</Text>
                      </View>
                    </TouchableOpacity>

                    {/* Card Body */}
                    <View style={styles.cardDetails}>
                      <View style={styles.cardTypeRow}>
                        <View style={styles.typeTag}>
                          <Text style={styles.typeTagText}>{item.type || 'Celebration'}</Text>
                        </View>
                        {Boolean(formatDisplayPrice(item.price, item.priceUnit, isTicket)) && (
                          <Text style={styles.cardPriceText}>
                            {formatDisplayPrice(item.price, item.priceUnit, isTicket)}
                          </Text>
                        )}
                      </View>

                      <TouchableOpacity onPress={() => handleOpenDetail(item)} activeOpacity={0.8}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        {item.subtitle ? (
                          <Text style={styles.itemSubtitle} numberOfLines={1}>
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </TouchableOpacity>

                      {item.location && (
                        <View style={styles.itemLocRow}>
                          <MapPin size={12} color="#e11d48" />
                          <Text style={styles.itemLocText} numberOfLines={1}>
                            {item.location}
                          </Text>
                          {userCoords && item.latitude && item.longitude ? (
                            <Text style={styles.distanceInlineText}>
                              • {formatDistance(calculateDistanceKm(userCoords.latitude, userCoords.longitude, item.latitude, item.longitude))}
                            </Text>
                          ) : null}
                        </View>
                      )}

                      {/* Dedicated Food Plate Rates Box (for Venues & Catering) */}
                      {(Boolean(item.pricePerPlateVeg) || Boolean(item.pricePerPlateNonVeg)) && (
                        <View style={styles.cardPlatesRow}>
                          {Boolean(item.pricePerPlateVeg) && (
                            <View style={styles.cardPlateVegBox}>
                              <View style={styles.vegDot} />
                              <Text style={styles.cardPlateVegText}>₹{item.pricePerPlateVeg} / veg plate</Text>
                            </View>
                          )}
                          {Boolean(item.pricePerPlateNonVeg) && (
                            <View style={styles.cardPlateNonVegBox}>
                              <View style={styles.nonVegDot} />
                              <Text style={styles.cardPlateNonVegText}>₹{item.pricePerPlateNonVeg} / non-veg</Text>
                            </View>
                          )}
                        </View>
                      )}

                      {/* Package Combos Inclusions Tag */}
                      {Array.isArray(item.packages) && item.packages.length > 0 && (
                        <View style={styles.cardPackageInclusionsRow}>
                          <Sparkles size={11} color="#b45309" />
                          <Text style={styles.cardPackageInclusionsText}>
                            {item.packages.length} Combos Available • Custom Food & Decor
                          </Text>
                        </View>
                      )}

                      {/* Category Specific Feature Badges */}
                      {(() => {
                        let p: any = item.amenitiesPolicy;
                        if (typeof p === 'string') {
                          try { p = JSON.parse(p); } catch { p = {}; }
                        }
                        p = p || {};
                        const itemType = (item.type || '').toUpperCase();
                        let badgeStr = '';

                        if (itemType.includes('PHOTO') || p.teamSizePhoto || p.deliverablesPhoto) {
                          const drone = p.deliverablesPhoto?.hasDrone ?? true;
                          const album = p.deliverablesPhoto?.albumPages || 40;
                          badgeStr = `${drone ? '🚁 4K Drone' : '📸 HD Shoot'} • 📖 ${album}p Album`;
                        } else if (itemType.includes('DJ') || p.soundSetupTier) {
                          const pyro = Boolean(p.specialFxRates?.coldPyroPrice);
                          badgeStr = `🎶 Grand Rig • ${pyro ? '🎆 Cold Pyro' : '4h Live Set'}`;
                        } else if (itemType.includes('CATERING') || p.cuisines) {
                          const isPureVeg = p.foodType === 'Pure Veg' || (item.pricePerPlateVeg && !item.pricePerPlateNonVeg);
                          const isNonVegOnly = (item.pricePerPlateNonVeg && !item.pricePerPlateVeg);
                          const foodLabel = isPureVeg ? '🥦 Pure Veg' : (isNonVegOnly ? '🍗 Non-Veg' : '🥦 Veg & Non-Veg');
                          badgeStr = `${foodLabel} • 🍽️ Royal Buffet`;
                        } else if (itemType.includes('MAKEUP') || p.makeupTechnique) {
                          const doorstep = p.isDoorstepAvailable ? '🚗 Doorstep Visit' : '💄 Studio Visit';
                          badgeStr = `✨ HD Bridal • ${doorstep}`;
                        } else if (itemType.includes('PANDIT') || p.supportedCeremonies) {
                          badgeStr = `🪔 Vedic Rituals • 🕉️ Hawan Samagri`;
                        } else if (itemType.includes('DECOR') || p.floralType) {
                          badgeStr = `🌸 Exotic Florals • ✨ Custom Neon`;
                        } else if (item.itemType !== 'TICKET' && !itemType.includes('TICKET') && !itemType.includes('PASS')) {
                          const valet = p.valetAvailable ?? true;
                          const ac = p.centralAc !== false;
                          const hasPkgs = Array.isArray(item.packages) && item.packages.length > 0;
                          badgeStr = `${hasPkgs ? `🎁 ${item.packages.length} Packages` : (valet ? '🅿️ Valet Parking' : '🅿️ Parking')} • ${ac ? '❄️ AC Hall' : 'Spacious'}`;
                        }

                        if (!badgeStr) return null;
                        return (
                          <View style={styles.cardCategoryFeatureRow}>
                            <Text style={styles.cardCategoryFeatureText}>{badgeStr}</Text>
                          </View>
                        );
                      })()}

                      {/* Capacity Badge in Item Bar */}
                      {(item.capacity || item.maxGuests) ? (
                        <View style={styles.cardCapacityRow}>
                          <View style={styles.cardCapacityBadge}>
                            <User size={11} color="#2563eb" style={{ marginRight: 4 }} />
                            <Text style={styles.cardCapacityText}>
                              {item.minGuests
                                ? `${item.minGuests} – ${item.capacity || item.maxGuests} Guests`
                                : `Up to ${item.capacity || item.maxGuests} Guests`}
                            </Text>
                          </View>
                        </View>
                      ) : null}

                      {/* Celebration Types Pills */}
                      {item.supportedCelebrations && item.supportedCelebrations.length > 0 ? (
                        <View style={styles.cardCelebRow}>
                          {item.supportedCelebrations.slice(0, 3).map((celeb: string) => {
                            const label =
                              celeb === 'WEDDING' ? '💍 Wedding' :
                              celeb === 'BIRTHDAY' ? '🎂 Birthday' :
                              celeb === 'OFFICE_EVENTS' ? '🏢 Corporate' :
                              celeb === 'ANNIVERSARY' ? '🥂 Anniversary' :
                              celeb === 'COCKTAIL_PARTY' ? '🎶 Party' :
                              celeb === 'FESTIVE' ? '🌸 Festive' :
                              celeb === 'REUNION' ? '🎓 Reunion' : '🎉 Event';
                            return (
                              <View key={celeb} style={styles.cardCelebBadge}>
                                <Text style={styles.cardCelebText}>{label}</Text>
                              </View>
                            );
                          })}
                        </View>
                      ) : null}

                      {/* Dual Action Buttons: Details + Book Now */}
                      <View style={styles.cardActionRow}>
                        <TouchableOpacity
                          style={styles.viewDetailBtn}
                          onPress={() => handleOpenDetail(item)}
                          activeOpacity={0.8}
                        >
                          <Text style={styles.viewDetailBtnText}>Details</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.bookNowBtn}
                          onPress={() => handleBookNow(item)}
                          activeOpacity={0.85}
                        >
                          {isTicket ? <Ticket size={14} color="#ffffff" /> : <Calendar size={14} color="#ffffff" />}
                          <Text style={styles.bookNowBtnText}>{isTicket ? 'Book Pass' : 'Reserve'}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Advanced Filter Modal */}
      <AdvancedFilterModal
        visible={isFilterModalOpen}
        filters={filters}
        totalMatches={filteredItems.length}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(updated) => setFilters(updated)}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {/* Review Booking / Payment Modal */}
      <PaymentModal
        visible={!!checkoutItem}
        item={checkoutItem}
        onClose={() => setCheckoutItem(null)}
        onSuccess={() => {
          setCheckoutItem(null);
        }}
      />

      {/* Sidebar Drawer */}
      <SidebarDrawer
        visible={isSidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenWallet={() => setWalletOpen(true)}
      />

      {/* Wallet Modal */}
      <WalletModal
        visible={isWalletOpen}
        onClose={() => setWalletOpen(false)}
        balance={0}
      />
      </View>
    </SwipeTabContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    height: 72,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    zIndex: 25,
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#e11d48',
    letterSpacing: -0.5,
  },
  avatarBorder: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    backgroundColor: '#f1f5f9',
  },
  avatar: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  scrollContent: {
    flexGrow: 1,
  },

  // Search & Filter Header
  searchSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  pageSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 1,
  },
  advancedFilterTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  advancedFilterTriggerActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  advancedFilterTriggerText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#e11d48',
  },
  advancedFilterTriggerTextActive: {
    color: '#ffffff',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  clearSearchBtn: {
    padding: 6,
  },
  filterChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  filterChipTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  activeSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  summaryPill: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  summaryPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  clearAllBtnSecondary: {
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  clearAllBtnTextSecondary: {
    fontSize: 11,
    fontWeight: '800',
    color: '#e11d48',
  },

  // Bento Grid
  gridContainer: {
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#0f172a',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  gridItemLarge: {
    width: '100%',
    height: 160,
  },
  gridItemSmall: {
    width: (width - 44) / 2,
    height: (width - 44) / 2,
  },
  gridImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  gridGradient: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  gridContent: {
    position: 'absolute',
    bottom: 12,
    left: 14,
    right: 14,
  },
  gridType: {
    fontSize: 9,
    fontWeight: '900',
    color: '#fda4af',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  gridTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  gridCount: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },

  // Results & Celebration Cards
  resultsContainer: {
    paddingHorizontal: 16,
    marginTop: 10,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  resultsCountBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  emptyResultsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  emptyResultsTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#334155',
    marginTop: 12,
  },
  emptyResultsSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 240,
  },
  resetFiltersBtn: {
    marginTop: 14,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  resetFiltersBtnText: {
    color: '#e11d48',
    fontSize: 12,
    fontWeight: '800',
  },
  clearAllBtn: {
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearAllBtnText: {
    color: '#e11d48',
    fontSize: 11,
    fontWeight: '800',
  },
  cardsGrid: {
    gap: 14,
  },
  celebrationCard: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  cardCover: {
    width: '100%',
    height: 180,
    position: 'relative',
    backgroundColor: '#f1f5f9',
  },
  cardImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardCoverOverlay: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: 'rgba(15, 23, 42, 0.15)',
  },
  cardLikeBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardRatingPill: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardRatingText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0f172a',
  },
  cardDetails: {
    padding: 16,
  },
  cardTypeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeTag: {
    backgroundColor: '#fff1f2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeTagText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#e11d48',
    textTransform: 'uppercase',
  },
  cardPriceText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0f172a',
  },
  itemTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  itemLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  itemLocText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    flex: 1,
  },
  distanceInlineText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284c7',
    marginLeft: 4,
  },
  cardCategoryFeatureRow: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 7,
    alignSelf: 'flex-start',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardCategoryFeatureText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#334155',
  },
  occasionSubSection: {
    backgroundColor: '#fff1f2',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#fecdd3',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  occasionSubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  occasionSubTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  occasionBadgePill: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  occasionBadgePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#e11d48',
  },
  occasionBannerSubtitle: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 8,
  },
  occasionSubScroll: {
    gap: 8,
    paddingRight: 16,
  },
  selectedSingleSubcatContainer: {
    marginTop: 6,
    gap: 8,
  },
  selectedSingleSubcatCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#e11d48',
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  selectedSingleTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedSingleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff1f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedSingleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  selectedSingleActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e11d48',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 3,
  },
  selectedSingleActiveText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  selectedSingleTagline: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  viewItemsPill: {
    backgroundColor: '#fff1f2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  viewItemsPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#e11d48',
  },
  showAllSubcatsBtn: {
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  showAllSubcatsBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  subCategoryBoxesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
    marginTop: 6,
  },
  subCategoryBoxCard: {
    width: '48.5%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    minHeight: 96,
    justifyContent: 'space-between',
  },
  subCategoryBoxCardActive: {
    borderColor: '#e11d48',
    backgroundColor: '#fff1f2',
    shadowColor: '#e11d48',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  subCategoryBoxTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  subCategoryBoxIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  subCategoryBoxIconWrapActive: {
    backgroundColor: '#ffe4e6',
    borderColor: '#fecdd3',
  },
  subCategoryBoxIconEmoji: {
    fontSize: 18,
  },
  subCategoryBoxActivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#e11d48',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  subCategoryBoxActivePillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  subCategoryBoxPill: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  subCategoryBoxPillText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748b',
  },
  subCategoryBoxLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 16,
    marginBottom: 2,
  },
  subCategoryBoxLabelActive: {
    color: '#be185d',
  },
  subCategoryBoxTagline: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748b',
  },
  occasionSubChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  occasionSubChipActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  occasionSubChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  occasionSubChipTextActive: {
    color: '#ffffff',
  },
  cardCapacityRow: {
    marginBottom: 8,
  },
  cardCapacityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  cardCapacityText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  cardCelebRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 10,
  },
  cardCelebBadge: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardCelebText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
  },
  trendingRow: {
    gap: 8,
    marginTop: 10,
    marginBottom: 4,
  },
  trendingPill: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  trendingPillActive: {
    backgroundColor: '#fff1f2',
    borderColor: '#fecdd3',
  },
  trendingPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  trendingPillTextActive: {
    color: '#e11d48',
    fontWeight: '900',
  },
  filterChipEmoji: {
    fontSize: 13,
    marginRight: 4,
  },
  cardTypePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  cardVerifiedPillExplore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  cardVerifiedTextExplore: {
    fontSize: 9,
    fontWeight: '800',
    color: '#059669',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  cardTypePillText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  cardCornerTagPill: {
    position: 'absolute',
    top: 10,
    right: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#e11d48',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 3,
  },
  cardCornerTagText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  itemSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginBottom: 4,
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  viewDetailBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewDetailBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#334155',
  },
  bookNowBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e11d48',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  bookNowBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  quickFiltersContainer: {
    backgroundColor: '#ffffff',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  quickFiltersScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  quickFilterChip: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  quickFilterChipActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  quickFilterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  quickFilterChipTextActive: {
    color: '#ffffff',
  },
  viewModeToggle: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  viewModeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
  },
  viewModeBtnActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  emptyPromptRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    marginBottom: 4,
  },
  emptyPromptChip: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  emptyPromptChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  cardPlatesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  cardPlateVegBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  vegDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16a34a',
  },
  cardPlateVegText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803d',
  },
  cardPlateNonVegBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  nonVegDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e11d48',
  },
  cardPlateNonVegText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#be123c',
  },
  cardPackageInclusionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fde68a',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 7,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  cardPackageInclusionsText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#92400e',
  },
  gridCardsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridCelebrationCard: {
    width: (width - 48 - 12) / 2,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 4,
  },
  gridCardCover: {
    width: '100%',
    height: 120,
    position: 'relative',
    backgroundColor: '#f1f5f9',
  },
  gridCardImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardRatingPillMini: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 2,
  },
  cardRatingTextMini: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#0f172a',
  },
  cardLikeBtnMini: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridCardDetails: {
    padding: 10,
  },
  gridItemType: {
    fontSize: 9,
    fontWeight: '800',
    color: '#e11d48',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  gridItemTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 4,
  },
  gridItemPrice: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 3,
  },
  gridPlateRateText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#15803d',
    marginBottom: 2,
  },
  gridItemCap: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#64748b',
  },
});
