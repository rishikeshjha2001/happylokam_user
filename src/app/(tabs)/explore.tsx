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

const { width } = Dimensions.get('window');

const BASE_CATEGORY_FILTERS = [
  'All',
  'Weddings',
  'Wedding Themes',
  'Wedding Offers',
  'Birthdays',
  'Birthday Themes',
  'Haldi & Sangeet',
  'Anniversary',
  'Bachelor Party',
  'Kitty Party',
  'Pool Party',
  'Cocktail Night',
  'Office Events',
  'Baby Shower',
  'Festive Puja',
  'Reunion',
  'DJ & Sound',
  'Bridal Makeup',
  'Catering',
  'Engagements',
  'Choreography',
  'Decor',
  'Pandit',
  'Venues',
  'Photography',
  'LokSafari',
  'Packages',
];

const CATEGORY_EMOJIS: Record<string, string> = {
  All: '🌟',
  Weddings: '👑',
  'Wedding Themes': '🏰',
  'Wedding Offers': '🏷️',
  Birthdays: '🎂',
  'Birthday Themes': '🎈',
  'Haldi & Sangeet': '💛',
  Anniversary: '💑',
  'Bachelor Party': '🎉',
  'Kitty Party': '☕',
  'Pool Party': '🏊‍♂️',
  'Cocktail Night': '🍸',
  'Office Events': '💼',
  'Baby Shower': '👶',
  'Festive Puja': '🪔',
  Reunion: '🤝',
  'DJ & Sound': '🎵',
  'Bridal Makeup': '💄',
  Catering: '🍛',
  Engagements: '💍',
  Choreography: '💃',
  Decor: '🌸',
  Pandit: '🪔',
  Venues: '🏰',
  Photography: '📸',
  LokSafari: '🌿',
  Packages: '🎁',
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

const formatDisplayPrice = (priceVal: any, unit?: string, isTicket?: boolean) => {
  if (priceVal === undefined || priceVal === null || priceVal === '') return '₹1,499';
  let formatted = '';
  if (typeof priceVal === 'number') {
    formatted = `₹${priceVal.toLocaleString('en-IN')}`;
  } else {
    const s = String(priceVal).trim();
    formatted = s.startsWith('₹') ? s : `₹${s}`;
  }
  const resolvedUnit = unit || (isTicket ? 'pass' : 'package');
  return `${formatted} / ${resolvedUnit}`;
};

export default function ExploreTab() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    category?: string;
    search?: string;
    priceRange?: string;
    sortBy?: 'featured' | 'price_low' | 'price_high' | 'rating';
    minRating?: string;
    city?: string;
    capacity?: string;
    amenities?: string;
  }>();

  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [venues, setVenues] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [adminItems, setAdminItems] = useState<any[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);

  // Advanced Filters State
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  // Modals
  const [checkoutItem, setCheckoutItem] = useState<any>(null);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isWalletOpen, setWalletOpen] = useState(false);

  const dynamicCategoryFilters = useMemo(() => {
    const list = ['All'];
    categories.forEach((c) => {
      if (c.type && !list.includes(c.type)) list.push(c.type);
    });
    BASE_CATEGORY_FILTERS.forEach((bc) => {
      if (!list.includes(bc)) list.push(bc);
    });
    return list;
  }, [categories]);

  useEffect(() => {
    if (params.category) {
      const match = dynamicCategoryFilters.find((c) => c.toLowerCase() === params.category?.toLowerCase());
      if (match) {
        setActiveCategory(match);
        if (!params.search) setSearchQuery('');
      } else {
        setSearchQuery(params.category);
      }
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
    params.category,
    params.search,
    params.priceRange,
    params.sortBy,
    params.minRating,
    params.city,
    params.capacity,
    params.amenities,
    dynamicCategoryFilters,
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
              image: c.image || 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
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

  const toggleLike = async (item: any) => {
    try {
      const isNowFav = await RoomDatabase.toggleFavorite(item);
      setLikedIds((prev) => (isNowFav ? [...prev, item.id] : prev.filter((i) => i !== item.id)));
    } catch {
      setLikedIds((prev) => (prev.includes(item.id) ? prev.filter((i) => i !== item.id) : [...prev, item.id]));
    }
  };

  const handleOpenDetail = (item: any) => {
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
        image: item.image || item.imageUrl || '',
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
        supportedCelebrations: item.supportedCelebrations ? JSON.stringify(item.supportedCelebrations) : undefined,
        addOnServices: item.addOnServices ? JSON.stringify(item.addOnServices) : undefined,
        celebrationPricing: item.celebrationPricing ? JSON.stringify(item.celebrationPricing) : undefined,
        amenitiesPolicy: item.amenitiesPolicy ? JSON.stringify(item.amenitiesPolicy) : undefined,
      },
    });
  };

  const handleBookNow = async (item: any) => {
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

  // Filtered Listings based on advanced multi-criteria engine
  const filteredItems = useMemo(() => {
    const combined = [...venues, ...packages, ...adminItems];

    return combined.filter((item) => {
      // 1. Category Filter with Semantic Matching
      if (activeCategory !== 'All') {
        const catKey = activeCategory.toLowerCase();
        const itemType = (item.type || '').toLowerCase();
        const itemTags = (item.tags || []).map((t: string) => String(t).toLowerCase()).join(' ');
        const itemTitle = (item.title || item.name || '').toLowerCase();
        const itemSection = (item.sectionTitle || '').toLowerCase();
        const celebList = Array.isArray(item.supportedCelebrations)
          ? item.supportedCelebrations.map((c: string) => String(c).toLowerCase().replace(/_/g, ' ')).join(' ')
          : '';

        let matchesCat = false;
        if (catKey.includes('wedding') || catKey.includes('mandap')) {
          matchesCat = itemType.includes('wedding') || itemType.includes('venue') || itemType.includes('palace') || itemType.includes('decor') || itemTags.includes('wedding') || itemTitle.includes('wedding') || itemTitle.includes('mandap') || itemTags.includes('varmala') || itemTitle.includes('palace') || itemTags.includes('hall') || itemSection.includes('wedding') || celebList.includes('wedding');
        } else if (catKey.includes('birthday') || catKey.includes('fiesta')) {
          matchesCat = itemType.includes('birthday') || itemTags.includes('birthday') || itemTitle.includes('birthday') || itemTitle.includes('party') || itemTags.includes('party') || itemTitle.includes('fiesta') || itemTags.includes('balloon') || itemType.includes('dj') || itemSection.includes('birthday') || celebList.includes('birthday');
        } else if (catKey.includes('haldi') || catKey.includes('sangeet')) {
          matchesCat = itemType.includes('haldi') || itemType.includes('sangeet') || itemTags.includes('haldi') || itemTags.includes('sangeet') || itemTitle.includes('haldi') || itemTitle.includes('sangeet') || celebList.includes('haldi') || celebList.includes('sangeet');
        } else if (catKey.includes('anniversary')) {
          matchesCat = itemType.includes('anniversary') || itemTags.includes('anniversary') || itemTitle.includes('anniversary') || celebList.includes('anniversary');
        } else if (catKey.includes('bachelor')) {
          matchesCat = itemType.includes('bachelor') || itemTags.includes('bachelor') || itemTitle.includes('bachelor') || celebList.includes('bachelor');
        } else if (catKey.includes('kitty')) {
          matchesCat = itemType.includes('kitty') || itemTags.includes('kitty') || itemTitle.includes('kitty') || celebList.includes('kitty');
        } else if (catKey.includes('pool')) {
          matchesCat = itemType.includes('pool') || itemTags.includes('pool') || itemTitle.includes('pool') || celebList.includes('pool');
        } else if (catKey.includes('cocktail')) {
          matchesCat = itemType.includes('cocktail') || itemTags.includes('cocktail') || itemTitle.includes('cocktail') || celebList.includes('cocktail');
        } else if (catKey.includes('puja') || catKey.includes('katha') || catKey.includes('festive')) {
          matchesCat = itemType.includes('puja') || itemTags.includes('puja') || itemTitle.includes('puja') || itemTags.includes('pandit') || celebList.includes('puja') || celebList.includes('festive');
        } else if (catKey.includes('reunion') || catKey.includes('farewell')) {
          matchesCat = itemType.includes('reunion') || itemTags.includes('reunion') || itemTitle.includes('reunion') || celebList.includes('reunion');
        } else if (catKey.includes('offer') || catKey.includes('deal')) {
          matchesCat = Boolean(item.badge || item.cornerTag || item.discount || item.tag || itemType.includes('offer') || itemTitle.includes('deal') || itemTags.includes('offer') || itemTags.includes('deal') || itemSection.includes('offer'));
        } else if (catKey.includes('loksafari') || catKey.includes('safari')) {
          matchesCat = itemType.includes('safari') || itemType.includes('resort') || itemTags.includes('safari') || itemTags.includes('pool') || itemTitle.includes('safari') || itemTitle.includes('resort') || itemTitle.includes('farmstay') || itemSection.includes('safari');
        } else if (catKey.includes('baby')) {
          matchesCat = itemType.includes('baby') || itemTags.includes('baby') || itemTitle.includes('baby') || itemTitle.includes('shower') || itemTags.includes('cradle') || celebList.includes('baby');
        } else if (catKey.includes('engagement') || catKey.includes('roka')) {
          matchesCat = itemType.includes('roka') || itemType.includes('engagement') || itemTitle.includes('engagement') || itemTitle.includes('roka') || itemTags.includes('sangeet') || itemTags.includes('ring');
        } else if (catKey.includes('corporate') || catKey.includes('office')) {
          matchesCat = itemType.includes('corporate') || itemType.includes('conference') || itemTitle.includes('corporate') || itemTags.includes('meeting') || itemType.includes('venue') || celebList.includes('corporate') || celebList.includes('office');
        } else if (catKey.includes('package')) {
          matchesCat = itemType.includes('package') || itemTags.includes('package') || itemTitle.includes('package') || itemSection.includes('package');
        } else if (catKey.includes('decor')) {
          matchesCat = itemType.includes('decor') || itemTags.includes('decor') || itemTitle.includes('decor') || itemTitle.includes('floral');
        } else if (catKey.includes('catering')) {
          matchesCat = itemType.includes('catering') || itemTags.includes('catering') || itemTitle.includes('catering') || itemTitle.includes('buffet') || itemTags.includes('ghee') || itemTitle.includes('food');
        } else if (catKey.includes('pandit')) {
          matchesCat = itemType.includes('pandit') || itemTags.includes('pandit') || itemTitle.includes('pandit') || itemTags.includes('vedic');
        } else if (catKey.includes('venue') || catKey.includes('palace') || catKey.includes('hall')) {
          matchesCat = itemType.includes('venue') || itemType.includes('palace') || itemType.includes('resort') || itemType.includes('haveli');
        } else if (catKey.includes('photo')) {
          matchesCat = itemType.includes('photo') || itemType.includes('shoot') || itemTags.includes('shoot') || itemTags.includes('photography');
        } else if (catKey.includes('dj') || catKey.includes('sound')) {
          matchesCat = itemType.includes('dj') || itemTags.includes('dj') || itemTitle.includes('dj') || itemTags.includes('sound') || itemTitle.includes('music');
        } else if (catKey.includes('makeup') || catKey.includes('bridal')) {
          matchesCat = itemType.includes('makeup') || itemTags.includes('makeup') || itemTitle.includes('makeup') || itemTags.includes('beauty') || itemTags.includes('bridal');
        } else if (catKey.includes('choreo') || catKey.includes('dance')) {
          matchesCat = itemType.includes('choreo') || itemTags.includes('dance') || itemTitle.includes('dance') || itemTitle.includes('sangeet');
        } else if (catKey.includes('theme')) {
          matchesCat = itemType.includes('theme') || itemTags.includes('theme') || itemTitle.includes('theme') || itemTitle.includes('setup') || itemTitle.includes('decor') || itemType.includes('venue') || itemSection.includes('theme');
        } else {
          matchesCat = itemType.includes(catKey) || itemTags.includes(catKey) || itemTitle.includes(catKey) || itemSection.includes(catKey) || celebList.includes(catKey);
        }

        if (!matchesCat) return false;
      }

      // 2. Advanced Multi-Keyword / NLP Search Matcher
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

        // Match tokens flexibly
        const hasMatch = queryTokens.some((tok) => haystack.includes(tok));
        if (!hasMatch) return false;
      }

      // 3. Price Range Filter
      const priceVal = parsePrice(item.price);
      if (filters.priceRange === 'under_50k' && priceVal > 50000) return false;
      if (filters.priceRange === '50k_150k' && (priceVal < 50000 || priceVal > 150000)) return false;
      if (filters.priceRange === '150k_300k' && (priceVal < 150000 || priceVal > 300000)) return false;
      if (filters.priceRange === 'above_300k' && priceVal < 300000) return false;

      // 4. Rating Filter
      if (filters.minRating > 0 && (item.rating || 0) < filters.minRating) return false;

      // 5. City / Location Filter
      if (filters.city !== 'All') {
        const targetCity = filters.city.toLowerCase().trim();
        const itemLoc = `${item.location || ''} ${item.city || ''} ${item.title || ''}`.toLowerCase();
        if (!itemLoc.includes(targetCity)) return false;
      }

      // 6. Amenities Filter
      if (filters.amenities.length > 0) {
        const itemTags = (item.tags || []).map((t: string) => t.toLowerCase());
        const hasAnyAmenity = filters.amenities.some((am) =>
          itemTags.some((tag: string) => tag.includes(am.toLowerCase().slice(0, 4)))
        );
        // Soft match if item has tags
        if (itemTags.length > 0 && !hasAnyAmenity) return false;
      }

      // 7. Celebration / Occasion Type Filter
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

      // 8. Per-Person / Catering Budget Filter
      if (filters.perPersonBudget && filters.perPersonBudget !== 'all') {
        const plateRate = item.pricePerPlateVeg || item.pricePerPlate || parsePrice(item.price);
        if (filters.perPersonBudget === 'under_500' && plateRate > 500) return false;
        if (filters.perPersonBudget === '500_1000' && (plateRate < 500 || plateRate > 1000)) return false;
        if (filters.perPersonBudget === '1000_2000' && (plateRate < 1000 || plateRate > 2000)) return false;
        if (filters.perPersonBudget === 'above_2000' && plateRate < 2000) return false;
      }

      // 9. Capacity Filter
      if (filters.capacity && filters.capacity !== 'all') {
        const cap = item.capacity || item.maxGuests || 200;
        if (filters.capacity === 'small' && cap > 100) return false;
        if (filters.capacity === 'medium' && (cap < 100 || cap > 300)) return false;
        if (filters.capacity === 'large' && (cap < 300 || cap > 800)) return false;
        if (filters.capacity === 'mega' && cap < 800) return false;
      }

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
  }, [venues, packages, adminItems, activeCategory, searchQuery, filters, userCoords]);

  const activeFilterCount =
    (activeCategory !== 'All' ? 1 : 0) +
    (filters.sortBy !== 'featured' ? 1 : 0) +
    (filters.priceRange !== 'all' ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.city !== 'All' ? 1 : 0) +
    (filters.capacity !== 'all' ? 1 : 0) +
    (filters.celebrationType && filters.celebrationType !== 'all' ? 1 : 0) +
    (filters.perPersonBudget && filters.perPersonBudget !== 'all' ? 1 : 0) +
    filters.amenities.length;
    (filters.sortBy !== 'featured' ? 1 : 0) +
    (filters.priceRange !== 'all' ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.city !== 'All' ? 1 : 0) +
    (filters.capacity !== 'all' ? 1 : 0) +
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

          {/* Horizontal Category Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
          >
            {dynamicCategoryFilters.map((filter) => {
              const isActive = activeCategory === filter;
              const emoji = CATEGORY_EMOJIS[filter] || '✨';
              return (
                <TouchableOpacity
                  key={filter}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                  onPress={() => {
                    setActiveCategory(filter);
                    if (searchQuery) setSearchQuery('');
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.filterChipEmoji}>{emoji}</Text>
                  <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                    {filter}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Quick Active Filter Pills Summary */}
          {activeFilterCount > 0 && (
            <View style={styles.activeSummaryRow}>
              <Text style={styles.summaryLabel}>Active Filters:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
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
                <TouchableOpacity onPress={() => setFilters(DEFAULT_FILTERS)} style={styles.clearAllBtn}>
                  <Text style={styles.clearAllBtnText}>Clear All</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          )}
        </View>

        {/* Bento Grid: Categories (When All or Search is Empty) */}
        {activeCategory === 'All' && !searchQuery.trim() && activeFilterCount === 0 && (
          <View style={styles.gridContainer}>
            {categories.map((cat, idx) => {
              const isLarge = cat.size === 'large';
              return (
                <TouchableOpacity
                  key={`cat-${cat.id || ''}-${cat.type || ''}-${idx}`}
                  style={[styles.gridItem, isLarge ? styles.gridItemLarge : styles.gridItemSmall]}
                  onPress={() => setActiveCategory(cat.type)}
                  activeOpacity={0.9}
                >
                  <Image source={{ uri: cat.image }} style={styles.gridImage} />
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

        {/* Filtered Celebration Cards List */}
        <View style={styles.resultsContainer}>
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>
              {activeCategory === 'All' ? 'Curated Listings' : `Verified ${activeCategory}`}
            </Text>
            <Text style={styles.resultsCountBadge}>{filteredItems.length} options found</Text>
          </View>

          {filteredItems.length === 0 ? (
            <View style={styles.emptyResultsBox}>
              <SlidersHorizontal size={40} color="#cbd5e1" />
              <Text style={styles.emptyResultsTitle}>No Matching Celebrations Found</Text>
              <Text style={styles.emptyResultsSub}>Try adjusting your budget, location, or rating filter.</Text>
              <TouchableOpacity
                style={styles.resetFiltersBtn}
                onPress={() => {
                  setFilters(DEFAULT_FILTERS);
                  setActiveCategory('All');
                  setSearchQuery('');
                }}
              >
                <Text style={styles.resetFiltersBtnText}>Reset All Filters</Text>
              </TouchableOpacity>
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
                      <Image source={{ uri: item.image }} style={styles.cardImg} />
                      <View style={styles.cardCoverOverlay} />

                      {/* Top Left Item Type Badge */}
                      <View style={styles.cardTypePill}>
                        {isTicket ? <Ticket size={11} color="#ffffff" /> : <Calendar size={11} color="#ffffff" />}
                        <Text style={styles.cardTypePillText}>{isTicket ? 'DIGITAL PASS' : 'RESERVATION'}</Text>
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
                        <Text style={styles.cardPriceText}>
                          {formatDisplayPrice(item.price, item.priceUnit, isTicket)}
                        </Text>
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
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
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
});
