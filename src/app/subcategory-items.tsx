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
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect } from 'react-native-svg';
import {
  ArrowLeft,
  Search,
  Star,
  MapPin,
  SlidersHorizontal,
  X,
  Ticket,
  Calendar,
  Heart,
  Sparkles,
  LayoutGrid,
  List,
  Check,
} from 'lucide-react-native';
import { DbCategory } from '../constants/databaseModels';
import { getVenues, getPackages, getCategories } from '../services/api';
import { getAdminCustomSections, getAdminCustomCategories } from '../services/adminSections';
import RoomDatabase from '../services/roomDatabase';
import { calculateDistanceKm, formatDistance } from '../utils/distance';
import PaymentModal from '../components/PaymentModal';
import AdvancedFilterModal, { DEFAULT_FILTERS, FilterState } from '../components/AdvancedFilterModal';
import { resolvePhotoUri } from '../utils/photo';
import { getItemCelebrationPhoto } from '../utils/celebrationPhoto';
import HappylokamWatermark from '../components/HappylokamWatermark';
import MLRecommendation from '../services/mlRecommendationEngine';
import {
  OCCASION_HIERARCHIES,
  DEFAULT_ALL_SUBCATEGORIES,
  PRIMARY_CELEBRATION_TABS,
  OccasionSubCategory,
} from '../constants/celebrationHierarchy';

const { width } = Dimensions.get('window');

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

const QUICK_FILTERS = [
  { id: 'all', label: 'All Items' },
  { id: 'pure_veg', label: '🥦 Pure Veg' },
  { id: 'under_50k', label: '💰 Under ₹50K' },
  { id: 'rating_45', label: '⭐ 4.5+ Rating' },
  { id: 'near_me', label: '📍 Near Me' },
  { id: 'ac_hall', label: '❄️ Central AC' },
  { id: 'valet', label: '🅿️ Valet' },
  { id: 'price_low', label: '📉 Price: Low to High' },
  { id: 'price_high', label: '📈 Price: High to Low' },
];

const CURATED_CELEBRATION_ITEMS = [
  {
    id: 'curated_dj_1',
    title: 'SoundX Pro DJ & Cold Pyro FX',
    subtitle: 'High-Wattage EDM & Club Music Rig',
    category: 'DJ_MUSIC',
    type: 'DJ_MUSIC',
    subCategory: 'Private Party DJ & Sound',
    price: 35000,
    priceUnit: 'per night',
    rating: 4.9,
    reviews: 78,
    location: 'Patna & Bihar',
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
    description: '12,000W JBL sound line-array, cold spark pyro guns, moving-head LED beam lights, dry-ice blast, and live party DJ.',
    features: ['12,000W JBL Sound', 'Cold Spark Guns', 'LED Dance Floor', 'Live DJ Mixing'],
    supportedCelebrations: ['BACHELOR_PARTY', 'WEDDING', 'BIRTHDAY', 'CORPORATE', 'REUNION'],
    tags: ['DJ', 'Music', 'Sound', 'Party', 'EDM', 'Bachelor'],
  },
  {
    id: 'curated_dj_2',
    title: 'Punjabi Dhol Beats & Bass Rig',
    subtitle: 'Authentic Live Dhol Squad',
    category: 'DJ_MUSIC',
    type: 'DJ_MUSIC',
    subCategory: 'Baraat DJ & Punjabi Dhol',
    price: 24000,
    priceUnit: 'per event',
    rating: 4.9,
    reviews: 52,
    location: 'Patna & NCR',
    image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
    description: 'High-energy live Punjabi Dhol players combined with custom electronic sound rig and low-fog dry ice blast.',
    features: ['Live Dhol Players', 'Low-Fog Dry Ice', 'Bass Boost Rig', 'Wireless Mics'],
    supportedCelebrations: ['BACHELOR_PARTY', 'WEDDING', 'BIRTHDAY', 'SANGEET'],
    tags: ['Dhol', 'DJ', 'Music', 'Party'],
  },
  {
    id: 'curated_villa_1',
    title: 'Palm Breeze Luxury Pool Farmhouse',
    subtitle: 'Private Pool Villa & Open Lawn',
    category: 'VENUE',
    type: 'VENUE',
    subCategory: 'Private Pool Villas & Lawns',
    price: 45000,
    priceUnit: 'per night',
    rating: 4.9,
    reviews: 42,
    location: 'Bihta Road, Patna',
    image: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=80',
    description: 'Ultra-exclusive private villa with heated swimming pool, manicured party lawn, barbecue deck, and poolside lounge.',
    features: ['Private Pool', 'Lawn Capacity 200', '4 AC Bedrooms', 'BBQ Grill'],
    supportedCelebrations: ['BACHELOR_PARTY', 'BIRTHDAY', 'POOL_PARTY', 'REUNION'],
    tags: ['Pool', 'Villa', 'Farmhouse', 'Bachelor Party', 'Lawn'],
  },
  {
    id: 'curated_cocktail_1',
    title: 'SkyLounge VIP Cocktail Tables & Bar',
    subtitle: 'Rooftop Lounge & Signature Mocktails',
    category: 'RESTAURANT',
    type: 'RESTAURANT',
    subCategory: 'Cocktail Lounges & VIP Tables',
    price: 18000,
    priceUnit: 'per table setup',
    rating: 4.8,
    reviews: 36,
    location: 'Fraser Road, Patna',
    image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
    description: 'Premium rooftop party lounge with reserved VIP tables, artisan cocktail mixers, gourmet appetizers, and ambient music.',
    features: ['VIP Bottle Service', 'Gourmet Tapas', 'Rooftop Skyline', 'DJ Booth'],
    supportedCelebrations: ['BACHELOR_PARTY', 'BIRTHDAY', 'CORPORATE'],
    tags: ['Cocktail', 'Lounge', 'Bar', 'VIP', 'Bachelor'],
  },
  {
    id: 'curated_photo_1',
    title: 'Cinematic 4K Cinema & Aerial Drone',
    subtitle: 'Award-Winning Celebration Cinematography',
    category: 'PHOTOGRAPHY',
    type: 'PHOTOGRAPHY',
    subCategory: 'Pre-Wedding & 4K Cinema',
    price: 55000,
    priceUnit: 'per day',
    rating: 5.0,
    reviews: 95,
    location: 'Patna & Bihar',
    image: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=800&q=80',
    description: 'Full-frame Sony cinema cameras, DJI Inspire 4K drones, candid photography squad, and same-day teaser edit.',
    features: ['Sony Cinema 4K', 'Aerial Drone', 'Candid Team', 'Same-Day Teaser'],
    supportedCelebrations: ['WEDDING', 'BACHELOR_PARTY', 'ANNIVERSARY', 'BIRTHDAY'],
    tags: ['Photography', '4K Drone', 'Cinema', 'Pre-Wedding'],
  },
];

export default function SubCategoryItemsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    celebration?: string;
    subCategory?: string;
    subCategoryLabel?: string;
    subCategoryIcon?: string;
    subCategoryTagline?: string;
    categoryKey?: string;
  }>();

  const celebrationKey = params.celebration || 'ALL';
  const subCategoryId = params.subCategory || 'ALL';
  const subCategoryLabel = params.subCategoryLabel || 'All Services';
  const subCategoryIcon = params.subCategoryIcon || '✨';
  const subCategoryTagline = params.subCategoryTagline || 'Verified event services';
  const categoryKey = params.categoryKey || 'ALL';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuickFilter, setActiveQuickFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [isLoading, setIsLoading] = useState(true);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const [venues, setVenues] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [adminItems, setAdminItems] = useState<any[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<any>(null);

  const occasionHierarchy = useMemo(() => {
    if (celebrationKey !== 'ALL') {
      return OCCASION_HIERARCHIES[celebrationKey] || null;
    }
    return null;
  }, [celebrationKey]);

  const celebrationTitle = occasionHierarchy?.title || (celebrationKey === 'ALL' ? 'Celebrations' : celebrationKey);
  const celebrationIcon = occasionHierarchy?.icon || '🎉';

  useEffect(() => {
    setIsLoading(true);
    const safetyTimer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);

    Promise.all([
      getVenues(),
      getPackages(),
      getAdminCustomSections(),
      getAdminCustomCategories(),
      getCategories(),
    ])
      .then(([vList, pList, secList, adminCats]) => {
        clearTimeout(safetyTimer);
        setVenues(vList || []);
        setPackages(pList || []);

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
      .catch(console.warn)
      .finally(() => {
        clearTimeout(safetyTimer);
        setIsLoading(false);
      });

    RoomDatabase.getFavorites().then((favs) => {
      setLikedIds(favs.map((f: any) => f.id));
    }).catch(() => {});

    RoomDatabase.getUserCoords().then((coords) => {
      if (coords) setUserCoords(coords);
    }).catch(() => {});

    const onBackPress = () => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/explore');
      }
      return true;
    };
    const backSub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backSub.remove();
  }, []);

  const handleSafeBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/explore');
    }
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
        celebration: celebrationKey !== 'ALL' ? celebrationKey : undefined,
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

  // Filter items matching strictly the selected subcategory & celebration
  const filteredItems = useMemo(() => {
    const combined = [...venues, ...packages, ...adminItems, ...CURATED_CELEBRATION_ITEMS];

    const result = combined.filter((item) => {
      // 1. Primary Celebration Filter (if celebration is specific)
      if (celebrationKey !== 'ALL') {
        const hierarchy = OCCASION_HIERARCHIES[celebrationKey];
        const tabIdLower = celebrationKey.toLowerCase();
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

        if (celebrationKey === 'RESTAURANT') {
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
        } else if (celebrationKey === 'CATERING') {
          matchesCelebration =
            matchesCelebration ||
            itemCat.includes('cater') ||
            itemType.includes('cater') ||
            itemTitle.includes('catering') ||
            itemTitle.includes('buffet') ||
            Boolean(item.pricePerPlateVeg) ||
            itemTags.includes('catering') ||
            itemTags.includes('food');
        } else if (celebrationKey === 'VENUE') {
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

      // 2. Strict Subcategory Service Filter
      if (categoryKey !== 'ALL') {
        const lCat = String(item.category || item.type || '').toUpperCase();
        const lTitle = String(item.title || item.name || '').toLowerCase();
        const lType = String(item.itemType || item.type || '').toUpperCase();
        const lSection = String(item.sectionTitle || '').toLowerCase();
        const lTags = (item.tags || []).map((t: string) => String(t).toLowerCase()).join(' ');
        const fullText = `${lCat} ${lTitle} ${lType} ${lSection} ${lTags}`.toLowerCase();

        let p: any = item.amenitiesPolicy;
        if (typeof p === 'string') {
          try { p = JSON.parse(p); } catch { p = {}; }
        }
        p = p || {};

        let matchesSub = false;

        if (categoryKey === 'VENUE') {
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
        } else if (categoryKey === 'RESTAURANT') {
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
        } else if (categoryKey === 'CATERING') {
          matchesSub =
            lCat.includes('CATER') ||
            lTitle.includes('catering') ||
            lTitle.includes('buffet') ||
            lTitle.includes('cake') ||
            lTitle.includes('food') ||
            Boolean(item.pricePerPlateVeg) ||
            p.cuisines !== undefined ||
            p.minDiningGuests !== undefined;
        } else if (categoryKey === 'PHOTOGRAPHY') {
          matchesSub =
            lCat.includes('PHOTO') ||
            lCat.includes('CINEMA') ||
            lTitle.includes('photo') ||
            lTitle.includes('shoot') ||
            lTitle.includes('cinema') ||
            p.teamSizePhoto !== undefined ||
            p.deliverablesPhoto !== undefined;
        } else if (categoryKey === 'DJ_MUSIC') {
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
        } else if (categoryKey === 'DECORATION') {
          matchesSub =
            lCat.includes('DECOR') ||
            lTitle.includes('decor') ||
            lTitle.includes('floral') ||
            lTitle.includes('balloon') ||
            p.floralType !== undefined ||
            p.stageDimensions !== undefined;
        } else if (categoryKey === 'MAKEUP') {
          matchesSub =
            lCat.includes('MAKEUP') ||
            lTitle.includes('makeup') ||
            lTitle.includes('bridal') ||
            p.makeupTechnique !== undefined ||
            p.isDoorstepAvailable !== undefined;
        } else if (categoryKey === 'MEHNDI') {
          matchesSub =
            lCat.includes('MEHNDI') ||
            lCat.includes('HENNA') ||
            lTitle.includes('mehndi') ||
            lTitle.includes('henna');
        } else if (categoryKey === 'PRIEST_PANDIT') {
          matchesSub =
            lCat.includes('PANDIT') ||
            lCat.includes('PRIEST') ||
            lTitle.includes('pandit') ||
            lTitle.includes('puja') ||
            p.supportedCeremonies !== undefined ||
            p.hawanSamagriIncluded !== undefined;
        } else if (categoryKey === 'CHOREOGRAPHY') {
          matchesSub =
            lCat.includes('CHOREO') ||
            lTitle.includes('dance') ||
            lTitle.includes('choreo');
        } else if (categoryKey === 'ENTERTAINER') {
          matchesSub =
            lCat.includes('ENTERTAIN') ||
            lTitle.includes('magic') ||
            lTitle.includes('mascot') ||
            lTitle.includes('tattoo') ||
            lTitle.includes('anchor') ||
            lTitle.includes('emcee');
        } else if (categoryKey === 'PACKAGE') {
          matchesSub =
            lCat.includes('PACKAGE') ||
            lType.includes('PACKAGE') ||
            lTitle.includes('package') ||
            lTitle.includes('combo') ||
            lTitle.includes('planner');
        }

        // Keywords fallback check from subCategoryLabel
        if (!matchesSub) {
          const labelWords = subCategoryLabel.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
          matchesSub = labelWords.some((w) => fullText.includes(w));
        }

        if (!matchesSub) return false;
      }

      // 3. Search Query Filter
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
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        const hasMatch = queryTokens.some((tok) => haystack.includes(tok));
        if (!hasMatch) return false;
      }

      // 4. Quick Filters
      if (activeQuickFilter === 'pure_veg') {
        const isVeg =
          item.pricePerPlateVeg && !item.pricePerPlateNonVeg;
        const text = `${item.title || ''} ${item.description || ''}`.toLowerCase();
        if (!isVeg && !text.includes('pure veg')) return false;
      } else if (activeQuickFilter === 'under_50k') {
        const p = parsePrice(item.price);
        if (p > 50000) return false;
      } else if (activeQuickFilter === 'rating_45') {
        if ((item.rating || 0) < 4.5) return false;
      } else if (activeQuickFilter === 'ac_hall') {
        const text = `${item.title || ''} ${item.description || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!text.includes('ac') && !text.includes('air condition')) return false;
      } else if (activeQuickFilter === 'valet') {
        const text = `${item.title || ''} ${item.description || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!text.includes('valet') && !text.includes('parking')) return false;
      }

      // 5. Left-Side Multi-Tab Advanced Filters
      const priceVal = parsePrice(item.price);
      if (filters.priceRange === 'under_50k' && priceVal > 50000) return false;
      if (filters.priceRange === '50k_150k' && (priceVal < 50000 || priceVal > 150000)) return false;
      if (filters.priceRange === '150k_300k' && (priceVal < 150000 || priceVal > 300000)) return false;
      if (filters.priceRange === 'above_300k' && priceVal < 300000) return false;
      if (filters.minPrice !== undefined && priceVal < filters.minPrice) return false;
      if (filters.maxPrice !== undefined && priceVal > filters.maxPrice) return false;
      if (filters.minRating > 0 && (item.rating || 0) < filters.minRating) return false;
      if (filters.city !== 'All') {
        const itemLoc = `${item.location || ''} ${item.city || ''} ${item.title || ''}`.toLowerCase();
        if (!itemLoc.includes(filters.city.toLowerCase().trim())) return false;
      }
      if (filters.capacity && filters.capacity !== 'all') {
        const cap = item.capacity || item.maxGuests || 200;
        if (filters.capacity === 'small' && cap > 100) return false;
        if (filters.capacity === 'medium' && (cap < 100 || cap > 300)) return false;
        if (filters.capacity === 'large' && (cap < 300 || cap > 800)) return false;
        if (filters.capacity === 'mega' && cap < 800) return false;
      }
      if (filters.amenities.length > 0) {
        const hay = `${item.title || ''} ${item.description || ''} ${(item.tags || []).join(' ')} ${(item.features || []).join(' ')}`.toLowerCase();
        if (!filters.amenities.every((a) => hay.includes(a.toLowerCase().slice(0, 4)))) return false;
      }
      if (filters.tags && filters.tags.length > 0) {
        const tagHay = `${item.subCategory || ''} ${item.title || ''} ${item.description || ''} ${(item.tags || []).join(' ')} ${(item.features || []).join(' ')}`.toLowerCase();
        if (!filters.tags.every((t) => tagHay.includes(t.toLowerCase()))) return false;
      }
      if (filters.verifiedOnly && item.partner && item.partner.isVerified === false) return false;
      if (filters.tokenAvailableOnly && (item.itemType === 'TICKET' || priceVal <= 1500)) return false;

      return true;
    });

    // Sort order
    if (activeQuickFilter === 'price_low' || filters.sortBy === 'price_low') {
      result.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
    } else if (activeQuickFilter === 'price_high' || filters.sortBy === 'price_high') {
      result.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
    } else if (filters.sortBy === 'rating') {
      result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if ((activeQuickFilter === 'near_me' || filters.sortBy === 'distance_near') && userCoords) {
      result.sort((a, b) => {
        const distA = a.latitude && a.longitude ? calculateDistanceKm(userCoords.latitude, userCoords.longitude, a.latitude, a.longitude) : 999999;
        const distB = b.latitude && b.longitude ? calculateDistanceKm(userCoords.latitude, userCoords.longitude, b.latitude, b.longitude) : 999999;
        return distA - distB;
      });
    }

    return result;
  }, [venues, packages, adminItems, celebrationKey, categoryKey, subCategoryLabel, searchQuery, activeQuickFilter, filters, userCoords]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Top Navigation Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={handleSafeBack}
          style={styles.backButton}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color="#0f172a" />
        </TouchableOpacity>

        <View style={styles.topBarCenter}>
          <View style={styles.celebrationBadgeMini}>
            <Text style={styles.celebrationBadgeMiniText}>
              {celebrationIcon} {celebrationTitle}
            </Text>
          </View>
          <Text style={styles.topBarTitle} numberOfLines={1}>
            {subCategoryIcon} {subCategoryLabel}
          </Text>
        </View>

        {/* View Mode & Filters Trigger */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity
            onPress={() => setIsFilterModalOpen(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: filters.priceRange !== 'all' || filters.minRating > 0 || filters.city !== 'All' || filters.amenities.length > 0 || (filters.tags || []).length > 0 ? '#e11d48' : '#fff1f2',
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#fecdd3',
            }}
            activeOpacity={0.85}
          >
            <SlidersHorizontal
              size={14}
              color={filters.priceRange !== 'all' || filters.minRating > 0 || filters.city !== 'All' || filters.amenities.length > 0 || (filters.tags || []).length > 0 ? '#ffffff' : '#e11d48'}
            />
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '800',
                color: filters.priceRange !== 'all' || filters.minRating > 0 || filters.city !== 'All' || filters.amenities.length > 0 || (filters.tags || []).length > 0 ? '#ffffff' : '#be123c',
              }}
            >
              Filters
            </Text>
          </TouchableOpacity>
          <View style={styles.viewToggleGroup}>
            <TouchableOpacity
              style={[styles.viewToggleBtn, viewMode === 'list' && styles.viewToggleBtnActive]}
              onPress={() => setViewMode('list')}
              activeOpacity={0.8}
            >
              <List size={16} color={viewMode === 'list' ? '#e11d48' : '#64748b'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewToggleBtn, viewMode === 'grid' && styles.viewToggleBtnActive]}
              onPress={() => setViewMode('grid')}
              activeOpacity={0.8}
            >
              <LayoutGrid size={16} color={viewMode === 'grid' ? '#e11d48' : '#64748b'} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Subcategory Banner */}
      <View style={styles.subcategoryHeaderCard}>
        <View style={styles.subcategoryHeaderRow}>
          <View style={styles.iconCircle}>
            <Text style={{ fontSize: 24 }}>{subCategoryIcon}</Text>
          </View>
          <View style={{ flex: 1, paddingLeft: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.headerSubcatTitle}>{subCategoryLabel}</Text>
              <View style={styles.activePill}>
                <Check size={9} color="#ffffff" strokeWidth={3} />
                <Text style={styles.activePillText}>Curated</Text>
              </View>
            </View>
            <Text style={styles.headerSubcatTagline} numberOfLines={1}>
              {subCategoryTagline}
            </Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{filteredItems.length}</Text>
            <Text style={styles.countBadgeSub}>Options</Text>
          </View>
        </View>
      </View>

      {/* Main Items Scroll Feed */}
      {isLoading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color="#e11d48" />
          <Text style={styles.loadingText}>Loading {subCategoryLabel} listings...</Text>
        </View>
      ) : filteredItems.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyContainer}>
          <View style={styles.emptyCard}>
            <SlidersHorizontal size={44} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No Listings Found</Text>
            <Text style={styles.emptySubtitle}>
              No verified options match your current filter in {subCategoryLabel}.
            </Text>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={() => {
                setSearchQuery('');
                setActiveQuickFilter('all');
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.resetButtonText}>Reset Filters</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.feedScroll,
            { paddingBottom: Math.max(insets.bottom, 16) + 32 },
          ]}
        >
          {viewMode === 'grid' ? (
            <View style={styles.gridWrap}>
              {filteredItems.map((item) => {
                const isLiked = likedIds.includes(item.id);
                const isTicket = item.itemType === 'TICKET' || (item.type?.toLowerCase().includes('ticket') || item.type?.toLowerCase().includes('pass'));
                const { uri, source, isVendorPhoto } = getItemCelebrationPhoto(item);

                return (
                  <View key={item.id} style={styles.gridCardOuter}>
                    <TouchableOpacity
                      style={styles.gridCard}
                      onPress={() => handleOpenDetail(item)}
                      activeOpacity={0.88}
                    >
                      <View style={styles.gridCardMedia}>
                        <Image source={uri ? { uri } : source} style={styles.gridCardImg} />
                        <View style={styles.cardCoverOverlay} />

                        {/* 3D Top Reflection Gloss Highlight */}
                        <View style={styles.reflectionGlossOverlay} pointerEvents="none">
                          <Svg height="60" width="100%" style={(StyleSheet.absoluteFill as any)}>
                            <Defs>
                              <SvgLinearGradient id={`gridGloss_${item.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
                                <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                                <Stop offset="45%" stopColor="#ffffff" stopOpacity="0.12" />
                                <Stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
                              </SvgLinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="100%" height="60" fill={`url(#gridGloss_${item.id})`} />
                          </Svg>
                        </View>

                        {/* Official happylokam Watermark Badge */}
                        <View style={styles.happylokamWatermarkBadgeMini} pointerEvents="none">
                          <View style={styles.watermarkGlassMini}>
                            <Text style={styles.watermarkBrandTextMini}>
                              happylokam
                            </Text>
                          </View>
                        </View>

                        {/* Curated Center Stamp when fallback is shown */}
                        {!isVendorPhoto && (
                          <View style={styles.watermarkCuratedBadgeMini} pointerEvents="none">
                            <Text style={styles.watermarkCuratedBrandMini}>
                              happylokam
                            </Text>
                          </View>
                        )}

                        {/* Wishlist */}
                        <TouchableOpacity
                          style={styles.wishlistMiniBtn}
                          onPress={() => toggleLike(item)}
                          activeOpacity={0.8}
                        >
                          <Heart
                            size={13}
                            color={isLiked ? '#e11d48' : '#ffffff'}
                            fill={isLiked ? '#e11d48' : 'transparent'}
                          />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.gridCardInfo}>
                        <Text style={styles.gridItemTitle} numberOfLines={1}>
                          {item.title || item.name}
                        </Text>
                        {Boolean(formatDisplayPrice(item.price, item.priceUnit, isTicket)) && (
                          <Text style={styles.gridItemPrice}>
                            {formatDisplayPrice(item.price, item.priceUnit, isTicket)}
                          </Text>
                        )}
                        {item.location ? (
                          <View style={styles.gridLocRow}>
                            <MapPin size={10} color="#e11d48" />
                            <Text style={styles.gridLocText} numberOfLines={1}>
                              {item.location}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.listWrap}>
              {filteredItems.map((item) => {
                const isLiked = likedIds.includes(item.id);
                const isTicket = item.itemType === 'TICKET' || (item.type?.toLowerCase().includes('ticket') || item.type?.toLowerCase().includes('pass'));
                const { uri, source, isVendorPhoto } = getItemCelebrationPhoto(item);

                return (
                  <View key={item.id} style={styles.listCardOuter}>
                    <View style={styles.listCard}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => handleOpenDetail(item)}
                        style={styles.listCardCover}
                      >
                        <Image source={uri ? { uri } : source} style={styles.listCardImg} />
                        <View style={styles.cardCoverOverlay} />

                        {/* 3D Top Reflection Gloss Highlight */}
                        <View style={styles.reflectionGlossOverlay} pointerEvents="none">
                          <Svg height="75" width="100%" style={(StyleSheet.absoluteFill as any)}>
                            <Defs>
                              <SvgLinearGradient id={`cardGloss_${item.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
                                <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                                <Stop offset="40%" stopColor="#ffffff" stopOpacity="0.12" />
                                <Stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
                              </SvgLinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="100%" height="75" fill={`url(#cardGloss_${item.id})`} />
                          </Svg>
                        </View>

                        {/* Official happylokam Watermark Badge */}
                        <View style={styles.happylokamWatermarkBadge} pointerEvents="none">
                          <View style={styles.watermarkGlass}>
                            <Text style={styles.watermarkBrandText}>
                              happylokam
                            </Text>
                          </View>
                        </View>

                        {/* Curated Celebration Center Watermark Stamp */}
                        {!isVendorPhoto && (
                          <View style={styles.watermarkCuratedBadge} pointerEvents="none">
                            <Text style={styles.watermarkCuratedBrand}>
                              happylokam
                            </Text>
                            <Text style={styles.watermarkCuratedTag}>CURATED CELEBRATION</Text>
                          </View>
                        )}

                        {/* Wishlist */}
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
                      </TouchableOpacity>

                      {/* 3D Card Body */}
                      <View style={styles.listCardBody}>
                        <TouchableOpacity onPress={() => handleOpenDetail(item)} activeOpacity={0.8}>
                          <View style={styles.cardHeaderRow}>
                            <Text style={styles.itemTitle} numberOfLines={1}>
                              {item.title || item.name}
                            </Text>
                            {Boolean(formatDisplayPrice(item.price, item.priceUnit, isTicket)) && (
                              <Text style={styles.cardPriceText}>
                                {formatDisplayPrice(item.price, item.priceUnit, isTicket)}
                              </Text>
                            )}
                          </View>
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

                        {/* Action Row: Book Now & View Details */}
                        <View style={styles.cardActionRow}>
                          <TouchableOpacity
                            style={styles.detailOutlineBtn}
                            onPress={() => handleOpenDetail(item)}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.detailOutlineBtnText}>View Details</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.bookNowBtn}
                            onPress={() => handleBookNow(item)}
                            activeOpacity={0.85}
                          >
                            <Text style={styles.bookNowBtnText}>Book Now</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}

      {/* Review Booking / Payment Modal */}
      <PaymentModal
        visible={!!checkoutItem}
        item={checkoutItem}
        onClose={() => setCheckoutItem(null)}
        onSuccess={() => {
          setCheckoutItem(null);
        }}
      />

      <AdvancedFilterModal
        visible={isFilterModalOpen}
        filters={filters}
        totalMatches={filteredItems.length}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(updated) => setFilters(updated)}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarCenter: {
    flex: 1,
    paddingHorizontal: 12,
  },
  celebrationBadgeMini: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff1f2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 2,
  },
  celebrationBadgeMiniText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#e11d48',
  },
  topBarTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  viewToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  viewToggleBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewToggleBtnActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  subcategoryHeaderCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#f43f5e',
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  subcategoryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff1f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSubcatTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e11d48',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    gap: 3,
  },
  activePillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  headerSubcatTagline: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  countBadge: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  countBadgeText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#e11d48',
  },
  countBadgeSub: {
    fontSize: 9,
    fontWeight: '600',
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  searchContainer: {
    paddingHorizontal: 16,
    marginTop: 10,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
    padding: 0,
  },
  quickFilterStrip: {
    marginTop: 8,
  },
  quickFilterScroll: {
    paddingHorizontal: 16,
    gap: 6,
  },
  quickFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  quickFilterChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  quickFilterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  quickFilterChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  centerLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  emptyContainer: {
    padding: 24,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '100%',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 14,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  resetButton: {
    marginTop: 16,
    backgroundColor: '#e11d48',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  resetButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  feedScroll: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  // 3D List View Cards
  listWrap: {
    gap: 18,
  },
  listCardOuter: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    marginHorizontal: 1,
    marginBottom: 6,
    shadowColor: '#090d16',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
  listCard: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
  },
  listCardCover: {
    height: 185,
    position: 'relative',
    backgroundColor: '#0f172a',
  },
  listCardImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardCoverOverlay: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
  },
  reflectionGlossOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 75,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  happylokamWatermarkBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    zIndex: 10,
  },
  watermarkGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.25)',
  },
  watermarkBrandText: {
    color: '#e11d48',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  watermarkBrandAccent: {
    color: '#e11d48',
    fontWeight: '900',
  },
  watermarkCuratedBadge: {
    position: 'absolute',
    top: '36%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  watermarkCuratedBrand: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  watermarkCuratedTag: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  cardLikeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  listCardBody: {
    padding: 16,
    backgroundColor: '#ffffff',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0f172a',
    flex: 1,
  },
  cardPriceText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#e11d48',
  },
  itemSubtitle: {
    fontSize: 12.5,
    color: '#64748b',
    marginTop: 3,
  },
  itemLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  itemLocText: {
    fontSize: 11.5,
    color: '#64748b',
    flex: 1,
  },
  distanceInlineText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#e11d48',
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  detailOutlineBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  detailOutlineBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  bookNowBtn: {
    flex: 1.2,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.35)',
  },
  bookNowBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
  },
  // 3D Grid View Cards
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  gridCardOuter: {
    width: '48.5%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    shadowColor: '#090d16',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  gridCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  gridCardMedia: {
    height: 125,
    position: 'relative',
    backgroundColor: '#0f172a',
  },
  gridCardImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  happylokamWatermarkBadgeMini: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    zIndex: 10,
  },
  watermarkGlassMini: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.25)',
  },
  watermarkBrandTextMini: {
    color: '#e11d48',
    fontSize: 9,
    fontWeight: '900',
  },
  watermarkCuratedBadgeMini: {
    position: 'absolute',
    top: '36%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  watermarkCuratedBrandMini: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  wishlistMiniBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridCardInfo: {
    padding: 10,
  },
  gridItemTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  gridItemPrice: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#e11d48',
    marginTop: 3,
  },
  gridLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 3,
  },
  gridLocText: {
    fontSize: 9.5,
    color: '#64748b',
    flex: 1,
  },
});
