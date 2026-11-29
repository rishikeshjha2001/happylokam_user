import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Dimensions,
  RefreshControl,
  StatusBar,
  Animated,
  Platform,
  Alert,
  BackHandler,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  Search,
  SlidersHorizontal,
  Sparkles,
  Gift,
  Camera,
  Coffee,
  Heart,
  Star,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Flame,
  Shield,
  Plus,
  Ticket,
  Menu,
  LogIn,
  Calendar,
  User as UserIcon,
  Navigation,
  X,
  Tag,
  Calculator,
  Compass,
  QrCode,
  Building2,
  Users,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react-native';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import Svg, { Defs, LinearGradient as SvgGradient, RadialGradient, Stop, Rect } from 'react-native-svg';
import { getHeroSlides, getVenues, getPackages, getUserWallet } from '../../services/api';
import { DbHeroSlide, DbVenue, DbPackage, DB_HERO_SLIDES } from '../../constants/databaseModels';
import RoomDatabase from '../../services/roomDatabase';
import { calculateDistanceKm, formatDistance } from '../../utils/distance';
import SwipeTabContainer from '../../components/SwipeTabContainer';
import { resolvePhotoUri } from '../../utils/photo';
import {
  AdminCustomSection,
  AdminCustomCategory,
  getAdminCustomSections,
  getAdminCustomCategories,
} from '../../services/adminSections';
import PaymentModal from '../../components/PaymentModal';
import { getItemCelebrationPhoto } from '../../utils/celebrationPhoto';
import HappylokamWatermark from '../../components/HappylokamWatermark';

export const getHeroImageSource = () => require('../../../assets/wedding_hero.jpg');
import SidebarDrawer from '../../components/SidebarDrawer';
import WalletModal from '../../components/WalletModal';
import AdminSectionModal from '../../components/AdminSectionModal';
import CelebrationDialog from '../../components/CelebrationDialog';
import SarahAiModal from '../../components/SarahAiModal';
import AdvancedFilterModal, {
  FilterState,
  DEFAULT_FILTERS,
} from '../../components/AdvancedFilterModal';
import OtaSync from '../../services/otaSync';
import MLRecommendation, { MLRecommendationResult } from '../../services/mlRecommendationEngine';
import {
  PRIMARY_CELEBRATION_TABS,
  DEFAULT_ALL_SUBCATEGORIES,
  OCCASION_HIERARCHIES,
} from '../../constants/celebrationHierarchy';

const { width } = Dimensions.get('window');

const CELEB_CARD_WIDTH = Math.round(width * 0.44);
const CELEB_CARD_MARGIN = 14;
const CELEB_ITEM_SIZE = CELEB_CARD_WIDTH + CELEB_CARD_MARGIN;
const CELEB_SPACER = (width - CELEB_CARD_WIDTH) / 2;

const CELEBRATION_ADVANCED_PHOTOS: Record<string, any> = {
  WEDDING: { uri: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80' },
  BIRTHDAY: { uri: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=800&q=80' },
  CORPORATE: { uri: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80' },
  HALDI_SANGEET: { uri: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=800&q=80' },
  ANNIVERSARY: { uri: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=800&q=80' },
  RESTAURANT: { uri: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80' },
  CATERING: { uri: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80' },
  VENUE: { uri: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80' },
  BACHELOR_PARTY: { uri: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80' },
  KITTY_PARTY: { uri: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80' },
  POOL_PARTY: { uri: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=80' },
  FESTIVE_PUJA: { uri: 'https://images.unsplash.com/photo-1609234656388-0ff363383899?auto=format&fit=crop&w=800&q=80' },
  BABY_SHOWER: { uri: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80' },
  REUNION: { uri: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80' },
};

const getCelebrationImageSource = (celeb: any) => {
  if (celeb?.image && typeof celeb.image === 'string' && (celeb.image.startsWith('http://') || celeb.image.startsWith('https://'))) {
    return { uri: celeb.image };
  }
  if (celeb?.id && CELEBRATION_ADVANCED_PHOTOS[celeb.id]) {
    return CELEBRATION_ADVANCED_PHOTOS[celeb.id];
  }
  switch (celeb?.id) {
    case 'WEDDING':
      return require('../../../assets/wedding_1.jpg');
    case 'BIRTHDAY':
      return require('../../../assets/birthday_1.jpg');
    case 'CORPORATE':
      return require('../../../assets/hero_corporate_events.jpg');
    case 'HALDI_SANGEET':
      return require('../../../assets/wedding_2.jpg');
    case 'ANNIVERSARY':
      return require('../../../assets/hero_wedding_rings.jpg');
    case 'FESTIVE_PUJA':
      return require('../../../assets/hero_vedic_vivah.jpg');
    case 'RESTAURANT':
      return require('../../../assets/hero_corporate_events.jpg');
    case 'CATERING':
      return require('../../../assets/wedding_3.jpg');
    case 'VENUE':
      return require('../../../assets/wedding_hero.jpg');
    default:
      return require('../../../assets/wedding_1.jpg');
  }
};

const PREMIUM_VENUES_DEFAULT = [
  {
    id: 'venue-grand-1',
    title: 'Raj Mahal Luxury Palace & Grand Lawn',
    name: 'Raj Mahal Luxury Palace & Grand Lawn',
    location: 'Naya Tola, Kumhrar, Patna',
    price: '₹1,80,000',
    rating: 4.9,
    reviews: 180,
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
    type: 'Palace Resort',
    category: 'VENUE',
    capacity: 1200,
    minGuests: 200,
    maxGuests: 1500,
    tags: ['Central AC', 'Crystal Chandeliers', '200 Valet Parking'],
    description: 'Bespoke royal palace banquet featuring a 40,000 sq.ft lawn, crystal ballroom, 12 luxury bride & groom suites, and 24/7 power backup.',
  },
  {
    id: 'venue-grand-2',
    title: 'The Oberoi Heritage Lake Lawn & Resort',
    name: 'The Oberoi Heritage Lake Lawn & Resort',
    location: 'Boring Road, Patna & Jaipur',
    price: '₹2,50,000',
    rating: 5.0,
    reviews: 210,
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
    type: 'Lakeside Lawn',
    category: 'VENUE',
    capacity: 2000,
    minGuests: 300,
    maxGuests: 2500,
    tags: ['Lakeside Vistas', 'Heritage Architecture', 'Helipad Access'],
    description: 'Grand open-air lakeside destination with royal arches, sprawling manicured gardens, sunset stage, and VIP hospitality lounge.',
  },
  {
    id: 'venue-grand-3',
    title: 'Kings Convention Centre & Pillarless Banquet',
    name: 'Kings Convention Centre & Pillarless Banquet',
    location: 'Baily Road, Patna & Hyderabad',
    price: '₹1,25,000',
    rating: 4.8,
    reviews: 130,
    image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80',
    type: 'Banquet Hall',
    category: 'VENUE',
    capacity: 800,
    minGuests: 100,
    maxGuests: 1000,
    tags: ['Acoustic Sound', 'Intelligent Lighting', 'Full Air Conditioned'],
    description: 'Ultra-modern pillarless banquet hall with 22-foot high ceilings, motorized stage trussing, professional green rooms, and premium dining hall.',
  },
  {
    id: 'venue-grand-4',
    title: 'Grand Imperial Ballrooms & Royal Garden',
    name: 'Grand Imperial Ballrooms & Royal Garden',
    location: 'Kankarbagh, Patna & Delhi NCR',
    price: '₹95,000',
    rating: 4.9,
    reviews: 115,
    image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80',
    type: 'Convention Hall',
    category: 'VENUE',
    capacity: 650,
    minGuests: 80,
    maxGuests: 750,
    tags: ['Bridal Suite Included', 'In-House Decor', 'Valet Parking'],
    description: 'Luxurious celebratory ballroom with Italian marble flooring, bespoke floral entryway, dedicated buffet zone, and comprehensive security.',
  },
];

const PREMIUM_CATERING_DEFAULT = [
  {
    id: 'cat-feast-1',
    title: 'Rajputana Shahi Dastarkhwan & Live Counters',
    name: 'Rajputana Shahi Dastarkhwan & Live Counters',
    location: 'Patna & Delhi NCR',
    price: '₹1,200',
    pricePerPlateVeg: 1200,
    pricePerGuest: 1200,
    rating: 4.9,
    reviews: 84,
    image: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80',
    type: 'Catering',
    category: 'CATERING',
    minGuests: 100,
    maxGuests: 1500,
    capacity: 1500,
    tags: ['Gourmet Buffet', 'Live Chaat & Tandoor', 'Royal Sweets'],
    description: 'Lavish multi-course wedding and reception banquet with live wood-fired tandoor, artisanal chaat street, and traditional dessert fountain.',
  },
  {
    id: 'cat-feast-2',
    title: '100% Pure Veg & Satvik Mahabhoj',
    name: '100% Pure Veg & Satvik Mahabhoj',
    location: 'Patna, Varanasi & Jaipur',
    price: '₹850',
    pricePerPlateVeg: 850,
    pricePerGuest: 850,
    rating: 5.0,
    reviews: 142,
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80',
    type: 'Catering',
    category: 'CATERING',
    minGuests: 50,
    maxGuests: 2000,
    capacity: 2000,
    tags: ['Pure Desi Ghee', 'No Onion Garlic Option', 'Temple Satvik'],
    description: 'Traditional satvik culinary feast cooked in 100% pure desi ghee, organic grains, seasonal delicacies, and authentic temple sweets.',
  },
  {
    id: 'cat-feast-3',
    title: 'Awadhi Nawabi Biryani & Galouti Counter',
    name: 'Awadhi Nawabi Biryani & Galouti Counter',
    location: 'Lucknow, Patna & Kolkata',
    price: '₹1,450',
    pricePerPlateVeg: 1450,
    pricePerGuest: 1450,
    rating: 4.9,
    reviews: 96,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    type: 'Catering',
    category: 'CATERING',
    minGuests: 100,
    maxGuests: 1200,
    capacity: 1200,
    tags: ['Dum Biryani', 'Mughlai Dastarkhwan', 'Shahi Tukda'],
    description: 'Authentic Nawabi celebration dining featuring slow-cooked dum biryani in earthen handis, melt-in-mouth kebabs, and saffron firni.',
  },
  {
    id: 'cat-feast-4',
    title: 'Global Fusion & Live Dessert Lounge',
    name: 'Global Fusion & Live Dessert Lounge',
    location: 'Bengaluru, Mumbai & Delhi',
    price: '₹1,650',
    pricePerPlateVeg: 1650,
    pricePerGuest: 1650,
    rating: 4.8,
    reviews: 73,
    image: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=800&q=80',
    type: 'Catering',
    category: 'CATERING',
    minGuests: 75,
    maxGuests: 800,
    capacity: 800,
    tags: ['Pan-Asian Dim Sum', 'Woodfired Pizza', 'Artisan Bakery'],
    description: 'Contemporary cocktail & reception experience featuring interactive cooking bars, sushi platters, gourmet pasta wheels, and nitrogen desserts.',
  },
];

const PREMIUM_MEHNDI_DEFAULT = [
  {
    id: 'mehndi-art-1',
    title: 'Zoya Khan Celebrity Bridal Henna Studio',
    name: 'Zoya Khan Celebrity Bridal Henna Studio',
    location: 'Patna, Mumbai & Delhi NCR',
    price: '₹8,500',
    rating: 5.0,
    reviews: 128,
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    type: 'Mehndi',
    category: 'MEHNDI',
    tags: ['Bridal Portrait', '100% Organic Henna', 'Dark Stain Guarantee'],
    description: 'Bespoke bridal henna featuring customized couple portraits, elephant processions, and organic chemical-free Rajasthani henna paste.',
  },
  {
    id: 'mehndi-art-2',
    title: 'Royal Marwari & Traditional Peacock Henna',
    name: 'Royal Marwari & Traditional Peacock Henna',
    location: 'Jaipur, Patna & Hyderabad',
    price: '₹5,500',
    rating: 4.9,
    reviews: 95,
    image: 'https://images.unsplash.com/photo-1595475207225-428b62bda831?auto=format&fit=crop&w=800&q=80',
    type: 'Mehndi',
    category: 'MEHNDI',
    tags: ['Marwari Motifs', 'Elbow-Length Bridal', 'Natural Eucalyptus'],
    description: 'Intricate classic Marwari and Rajasthani patterns with delicate jaal, Radha-Krishna motifs, and deep mahogany stain guarantee.',
  },
  {
    id: 'mehndi-art-3',
    title: 'Indo-Arabic & Contemporary Minimalist Henna',
    name: 'Indo-Arabic & Contemporary Minimalist Henna',
    location: 'Bengaluru, Pune & Patna',
    price: '₹3,500',
    rating: 4.9,
    reviews: 64,
    image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80',
    type: 'Mehndi',
    category: 'MEHNDI',
    tags: ['Negative Space Art', 'Modern Mandala', 'Quick Application'],
    description: 'Trendy Indo-Arabic floral vines and geometric negative-space mandalas perfect for bridesmaids, sangeet guests, and stylish brides.',
  },
  {
    id: 'mehndi-art-4',
    title: 'Grand Sangeet Mehndi Fiesta Package',
    name: 'Grand Sangeet Mehndi Fiesta Package',
    location: 'All India Service',
    price: '₹14,000',
    rating: 5.0,
    reviews: 82,
    image: 'https://images.unsplash.com/photo-1516914943479-89db7d9ae7f2?auto=format&fit=crop&w=800&q=80',
    type: 'Mehndi',
    category: 'MEHNDI',
    tags: ['Bride + 15 Guests', 'Team of 4 Artists', 'Premium Goodie Cones'],
    description: 'Complete family sangeet henna entourage with 4 expert artists applying continuous henna for the bride and up to 15 family members.',
  },
];

const QUICK_CATEGORIES = [
  { id: 'q1', name: 'Weddings', icon: Sparkles, color: '#e11d48', bg: '#ffe4e6', border: '#fecdd3' },
  { id: 'q2', name: 'Birthdays', icon: Gift, color: '#4f46e5', bg: '#e0e7ff', border: '#c7d2fe' },
  { id: 'q3', name: 'Shoots', icon: Camera, color: '#db2777', bg: '#fce7f3', border: '#fbcfe8' },
  { id: 'q4', name: 'Catering', icon: Coffee, color: '#d97706', bg: '#fef3c7', border: '#fde68a' },
];

export default function HomeTab() {
  const insets = useSafeAreaInsets();

  const [slides, setSlides] = useState<DbHeroSlide[]>(DB_HERO_SLIDES);
  const [carouselWidth, setCarouselWidth] = useState(width);
  const [venues, setVenues] = useState<DbVenue[]>([]);
  const [packages, setPackages] = useState<DbPackage[]>([]);
  const [adminSections, setAdminSections] = useState<AdminCustomSection[]>([]);
  const [adminCategories, setAdminCategories] = useState<AdminCustomCategory[]>([]);
  const [recommendations, setRecommendations] = useState<MLRecommendationResult[]>([]);
  const [userProfile, setUserProfile] = useState<{ name: string; email: string; balance: number } | null>(null);

  const [currentSlide, setCurrentSlide] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All India');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const handleToggleLike = (id: string) => {
    setLikedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };
  const [refreshing, setRefreshing] = useState(false);

  // Modals & Filters
  const [checkoutItem, setCheckoutItem] = useState<any>(null);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isWalletOpen, setWalletOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isSarahModalOpen, setIsSarahModalOpen] = useState(false);
  const [homeFilters, setHomeFilters] = useState<FilterState>(DEFAULT_FILTERS);

  // Animated Scroll Value for Center-Enlarged Celebrations Carousel
  const celebScrollRef = useRef<any>(null);
  const celebScrollX = useRef(new Animated.Value(0)).current;
  const celebActiveIndex = useRef(0);
  const isCelebUserScrolling = useRef(false);
  const celebResumeTimer = useRef<any>(null);

  // Curated lists blending database listings with rich defaults
  const liveVenues = React.useMemo(() => {
    const fromDb = venues.filter((v: any) => v.category === 'VENUE' || v.type === 'VENUE' || v.category === 'Venues' || (v.title && (v.title.toLowerCase().includes('resort') || v.title.toLowerCase().includes('palace') || v.title.toLowerCase().includes('banquet') || v.title.toLowerCase().includes('lawn'))));
    if (fromDb.length >= 4) return fromDb;
    const merged = [...fromDb];
    PREMIUM_VENUES_DEFAULT.forEach((pv) => {
      if (!merged.some(m => m.id === pv.id)) merged.push(pv as any);
    });
    return merged;
  }, [venues]);

  const liveCatering = React.useMemo(() => {
    const fromDb = venues.filter((v: any) => v.category === 'CATERING' || v.type === 'CATERING' || (v.tags && v.tags.some((t: string) => t.toLowerCase().includes('catering') || t.toLowerCase().includes('buffet'))) || (v.title && (v.title.toLowerCase().includes('catering') || v.title.toLowerCase().includes('buffet') || v.title.toLowerCase().includes('feast'))));
    if (fromDb.length >= 4) return fromDb;
    const merged = [...fromDb];
    PREMIUM_CATERING_DEFAULT.forEach((pc) => {
      if (!merged.some(m => m.id === pc.id)) merged.push(pc as any);
    });
    return merged;
  }, [venues]);

  const liveMehndi = React.useMemo(() => {
    const fromDb = venues.filter((v: any) => v.category === 'MEHNDI' || v.type === 'MEHNDI' || (v.tags && v.tags.some((t: string) => t.toLowerCase().includes('mehndi') || t.toLowerCase().includes('henna'))) || (v.title && (v.title.toLowerCase().includes('mehndi') || v.title.toLowerCase().includes('henna') || v.title.toLowerCase().includes('mehendi'))));
    if (fromDb.length >= 4) return fromDb;
    const merged = [...fromDb];
    PREMIUM_MEHNDI_DEFAULT.forEach((pm) => {
      if (!merged.some(m => m.id === pm.id)) merged.push(pm as any);
    });
    return merged;
  }, [venues]);

  // Dynamic Celebration Slider Categories (Curated or Dynamic Admin Categories)
  const celebrationSliderList = React.useMemo(() => {
    if (adminCategories && adminCategories.length > 0) {
      return adminCategories.map((c) => ({
        id: c.id,
        label: c.name,
        icon: c.tag || '✨',
        image: c.image,
        isAdminCategory: true,
      }));
    }
    return PRIMARY_CELEBRATION_TABS.filter((t) => t.id !== 'ALL');
  }, [adminCategories]);

  // Auto-Loop Category Slider Animation
  useEffect(() => {
    const listLen = celebrationSliderList.length;
    if (listLen <= 1) return;

    const interval = setInterval(() => {
      if (!isCelebUserScrolling.current && celebScrollRef.current) {
        celebActiveIndex.current = (celebActiveIndex.current + 1) % listLen;
        celebScrollRef.current.scrollTo({
          x: celebActiveIndex.current * CELEB_ITEM_SIZE,
          animated: true,
        });
      }
    }, 2800);

    return () => clearInterval(interval);
  }, [celebrationSliderList.length]);


  const CITIES_LIST = [
    'All India',
    'Patna',
    'Hyderabad',
    'Mumbai',
    'Delhi NCR',
    'Bengaluru',
    'Pune',
    'Jaipur',
    'Kolkata',
    'Chennai',
    'Ahmedabad',
    'Lucknow',
    'Chandigarh',
    'Varanasi',
  ];

  const handleDetectGps = async () => {
    try {
      setDetectingGps(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location Permission', 'Please enable location permissions or choose your city manually.');
        setDetectingGps(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      setUserCoords(coords);
      await RoomDatabase.saveUserCoords(coords);
      const [address] = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      const cityName = address?.city || address?.district || address?.subregion || 'Patna';
      setSelectedCity(cityName);
      await RoomDatabase.saveLocation(cityName);
      setIsLocationModalOpen(false);
    } catch (e) {
      Alert.alert('GPS Notice', 'Could not detect location automatically. Please select your city manually.');
    } finally {
      setDetectingGps(false);
    }
  };

  const handleSelectCity = async (cityName: string) => {
    setSelectedCity(cityName);
    await RoomDatabase.saveLocation(cityName);
    setIsLocationModalOpen(false);
  };

  // Hero animation
  const slideOpacity = useRef(new Animated.Value(1)).current;

  const loadData = async () => {
    try {
      const [heroData, venueData, pkgData, session, customSecs, customCats, savedLoc, favs, serverWallet, savedCoords] = await Promise.all([
        getHeroSlides(),
        getVenues(),
        getPackages(),
        RoomDatabase.getUserSession(),
        getAdminCustomSections(),
        getAdminCustomCategories(),
        RoomDatabase.getLocation(),
        RoomDatabase.getFavorites(),
        getUserWallet().catch(() => ({ walletBalance: 0 })),
        RoomDatabase.getUserCoords(),
      ]);

      if (savedCoords) {
        setUserCoords(savedCoords);
      }

      if (favs && Array.isArray(favs)) {
        setLikedIds(favs.map((f: any) => f.id));
      }

      if (customCats && Array.isArray(customCats)) {
        setAdminCategories(customCats);
      }

      if (heroData && heroData.length > 0) {
        setSlides(heroData);
      } else {
        setSlides(DB_HERO_SLIDES);
      }

      setVenues(venueData);
      setPackages(pkgData);
      setAdminSections(customSecs);

      // Compute AI/ML Recommendations across Catalog
      try {
        const candidateItems: any[] = [
          ...(venueData || []).map((v: any) => ({
            id: v.id,
            title: v.title || v.name,
            category: v.category || 'VENUE',
            price: typeof v.price === 'number' ? v.price : (Number(v.pricePerPlateVeg || v.baseHallPrice || 0)),
            rating: Number(v.rating || 0),
            capacity: Number(v.capacity || v.maxGuests || 0),
            location: v.location || v.city || '',
            image: v.image || v.imageUrl || '',
            type: v.type || 'VENUE',
            tags: Array.isArray(v.tags) ? v.tags : [],
          })),
          ...(pkgData || []).map((p: any) => ({
            id: p.id,
            title: p.title || p.name,
            category: 'PACKAGE',
            price: typeof p.price === 'number' ? p.price : (Number(p.pricePerPlateVeg || p.baseHallPrice || 0)),
            rating: Number(p.rating || 0),
            capacity: Number(p.capacity || p.maxGuests || 0),
            location: p.location || '',
            image: p.image || p.imageUrl || '',
            type: 'PACKAGE',
            tags: Array.isArray(p.tags) ? p.tags : [],
          })),
          ...(customSecs || []).flatMap((s: any) =>
            (s.items || []).map((it: any) => ({
              id: it.id,
              title: it.title || it.name,
              category: it.type || s.title || 'CELEBRATION',
              price: typeof it.price === 'number' ? it.price : (Number(it.pricePerPlateVeg || it.baseHallPrice || 0)),
              rating: Number(it.rating || 0),
              capacity: Number(it.capacity || it.maxGuests || 0),
              location: it.location || '',
              image: it.image || it.imageUrl || '',
              type: it.itemType || it.type || 'CELEBRATION',
              tags: Array.isArray(it.tags) ? it.tags : [],
            }))
          ),
        ];

        const recs = MLRecommendation.recommend(candidateItems, {
          userCity: savedLoc || 'Patna',
          limit: 6,
        });
        setRecommendations(recs);
      } catch (recErr) {
        console.warn('ML recommendation error:', recErr);
      }

      if (savedLoc) {
        setSelectedCity(savedLoc);
      }
      const liveBal = typeof serverWallet?.walletBalance === 'number' ? serverWallet.walletBalance : (session?.walletBalance || 0);
      if (session && session.name) {
        setUserProfile({
          name: session.name,
          email: session.email || '',
          balance: liveBal,
        });
      } else {
        setUserProfile(null);
      }
    } catch (e) {
      console.warn('Home data load error:', e);
    }
  };

  useEffect(() => {
    loadData();

    // Start live OTA auto-sync for instant updates when admin uploads new items
    OtaSync.startAutoSync(20000);
    const unsubscribeOta = OtaSync.subscribe(() => {
      loadData();
    });

    return () => {
      unsubscribeOta();
      OtaSync.stopAutoSync();
    };
  }, []);

  // Focused hardware back press listener: dismisses modals or navigates back; only exits if at root Home
  useFocusEffect(
    useCallback(() => {
      const backAction = () => {
        if (isSidebarOpen) {
          setSidebarOpen(false);
          return true;
        }
        if (isWalletOpen) {
          setWalletOpen(false);
          return true;
        }
        if (isAdminModalOpen) {
          setIsAdminModalOpen(false);
          return true;
        }
        if (isLocationModalOpen) {
          setIsLocationModalOpen(false);
          return true;
        }
        if (isFilterModalOpen) {
          setIsFilterModalOpen(false);
          return true;
        }
        if (checkoutItem) {
          setCheckoutItem(null);
          return true;
        }
        setShowExitDialog(true);
        return true;
      };

      const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
      return () => backHandler.remove();
    }, [isSidebarOpen, isWalletOpen, isAdminModalOpen, isLocationModalOpen, isFilterModalOpen, checkoutItem])
  );



  // Slide rotation timer synchronized with smooth cinematic crossfade
  const currentSlideRef = useRef(0);
  const touchStartX = useRef(0);

  useEffect(() => {
    currentSlideRef.current = currentSlide;
  }, [currentSlide]);

  const goToSlide = (index: number) => {
    if (index < 0 || index >= slides.length) return;
    Animated.timing(slideOpacity, {
      toValue: 0.35,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      setCurrentSlide(index);
      Animated.timing(slideOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleNextSlide = () => {
    if (slides.length <= 1) return;
    const next = (currentSlideRef.current + 1) % slides.length;
    goToSlide(next);
  };

  const handlePrevSlide = () => {
    if (slides.length <= 1) return;
    const prev = (currentSlideRef.current - 1 + slides.length) % slides.length;
    goToSlide(prev);
  };

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      const next = (currentSlideRef.current + 1) % slides.length;
      goToSlide(next);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const toggleLike = async (item: any) => {
    const itemObj = typeof item === 'string' ? { id: item, title: 'Saved Item' } : item;
    try {
      const isNowFav = await RoomDatabase.toggleFavorite(itemObj);
      setLikedIds((prev) => (isNowFav ? [...prev, itemObj.id] : prev.filter((i) => i !== itemObj.id)));
    } catch {
      setLikedIds((prev) => (prev.includes(itemObj.id) ? prev.filter((i) => i !== itemObj.id) : [...prev, itemObj.id]));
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

  const activeHero = slides[currentSlide] || {
    title: 'Summer Wedding Fiesta',
    subtitle: 'Flat 20% off on premium venues',
    image: 'hero_birthday_throne',
    badge: 'Featured',
  };

  // Convert raw descriptions to clean, punchy taglines for the vignette
  const getCleanTagline = (hero: DbHeroSlide) => {
    if (hero.subtitle && hero.subtitle.length < 50) return hero.subtitle;
    if (hero.badge?.toLowerCase().includes('birthday')) return 'All-inclusive birthday bashes from ₹25k';
    if (hero.badge?.toLowerCase().includes('sacred') || hero.badge?.toLowerCase().includes('wedding'))
      return 'Flat 20% off on grand royal mandaps';
    return hero.subtitle || 'Experience grandeur like never before';
  };

  const homeActiveFilterCount =
    (homeFilters.category !== 'All' ? 1 : 0) +
    (homeFilters.sortBy !== 'featured' ? 1 : 0) +
    (homeFilters.priceRange !== 'all' ? 1 : 0) +
    (homeFilters.minRating > 0 ? 1 : 0) +
    (homeFilters.city !== 'All' ? 1 : 0) +
    (homeFilters.capacity !== 'all' ? 1 : 0) +
    homeFilters.amenities.length;

  const searchSuggestions = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    const allSecItems = adminSections.flatMap((s) => s.items || []);
    const pool = [...allSecItems, ...venues, ...packages];
    const seen = new Set<string>();
    const results: any[] = [];
    pool.forEach((it: any) => {
      const id = it.id || it.title;
      if (!seen.has(id)) {
        seen.add(id);
        const celebStr = Array.isArray(it.supportedCelebrations) ? it.supportedCelebrations.join(' ') : '';
        const text = `${it.title || it.name || ''} ${it.location || it.city || ''} ${it.type || ''} ${(it.tags || []).join(' ')} ${celebStr}`.toLowerCase();
        if (text.includes(q)) {
          results.push(it);
        }
      }
    });
    return results.slice(0, 4);
  }, [searchQuery, adminSections, venues, packages]);

  // Safe area top for status bar clearance (ensures greeting header is never cut off)
  const headerTopPadding = Math.max(insets.top + 10, 48);
  const heroBannerHeight = 410 + Math.max(insets.top, 24);

  // Safe area bottom for 3-button < o [] navigation and bottom dock
  const contentBottomPadding = 90 + Math.max(insets.bottom, 24);

  return (
    <View style={styles.container}>
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

        {/* ============================================================== */}
        {/* CLEAN TOP HEADER (HERO REMOVED)                               */}
        {/* ============================================================== */}
        <View style={[styles.cleanTopHeader, { paddingTop: Math.max(insets.top + 10, 48) }]}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => setSidebarOpen(true)}
            activeOpacity={0.8}
          >
            <Menu size={22} color="#0f172a" strokeWidth={2.4} />
          </TouchableOpacity>

          <View style={styles.headerCenterCol}>
            <View style={styles.brandRow}>
              <Text style={styles.brandText}>happylokam</Text>
            </View>
            <TouchableOpacity
              style={styles.cleanLocationPill}
              onPress={() => setIsLocationModalOpen(true)}
              activeOpacity={0.8}
            >
              <MapPin size={11} color="#e11d48" />
              <Text style={styles.cleanLocationText} numberOfLines={1}>
                {selectedCity}
              </Text>
              <ChevronDown size={11} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={styles.headerRightActions}>
            {userProfile && userProfile.name ? (
              <TouchableOpacity
                style={styles.cleanUserBtn}
                onPress={() => router.push('/(tabs)/profile')}
                activeOpacity={0.8}
              >
                <View style={styles.cleanUserAvatar}>
                  <UserIcon size={12} color="#ffffff" />
                </View>
                <Text style={styles.cleanUserText} numberOfLines={1}>
                  {userProfile.name.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.cleanSignInBtn}
                onPress={() => router.push('/login')}
                activeOpacity={0.85}
              >
                <LogIn size={13} color="#ffffff" />
                <Text style={styles.cleanSignInText}>Sign In</Text>
              </TouchableOpacity>
            )}

            {/* Sarah AI Concierge Button */}
            <TouchableOpacity
              style={styles.sarahHeaderBtn}
              onPress={() => setIsSarahModalOpen(true)}
              activeOpacity={0.8}
            >
              <View style={styles.sarahHeaderAvatar}>
                <Text style={styles.sarahHeaderAvatarText}>S</Text>
              </View>
              <Text style={styles.sarahHeaderBtnText}>Sarah AI</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cleanBellBtn}
              onPress={() => router.push('/notifications')}
              activeOpacity={0.8}
            >
              <Bell size={19} color="#0f172a" />
              <View style={styles.bellAlertDot} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: contentBottomPadding }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e11d48" />}
        >
          {/* ============================================================== */}
          {/* 1. ANIMATED CELEBRATIONS & EVENTS CAROUSEL (AUTO-LOOPING)      */}
          {/* ============================================================== */}
          <View style={{ marginTop: 10, marginBottom: 10 }}>
            <Animated.ScrollView
              ref={celebScrollRef}
              horizontal
              nestedScrollEnabled={true}
              showsHorizontalScrollIndicator={false}
              snapToInterval={CELEB_ITEM_SIZE}
              decelerationRate="fast"
              contentContainerStyle={{
                paddingHorizontal: Math.max(CELEB_SPACER - CELEB_CARD_MARGIN / 2, 16),
                paddingVertical: 14,
              }}
              onScroll={Animated.event(
                [{ nativeEvent: { contentOffset: { x: celebScrollX } } }],
                { useNativeDriver: true }
              )}
              onScrollBeginDrag={() => {
                isCelebUserScrolling.current = true;
                if (celebResumeTimer.current) clearTimeout(celebResumeTimer.current);
              }}
              onScrollEndDrag={(e) => {
                const offX = e.nativeEvent.contentOffset.x;
                celebActiveIndex.current = Math.max(0, Math.min(Math.round(offX / CELEB_ITEM_SIZE), celebrationSliderList.length - 1));
                if (celebResumeTimer.current) clearTimeout(celebResumeTimer.current);
                celebResumeTimer.current = setTimeout(() => {
                  isCelebUserScrolling.current = false;
                }, 2500);
              }}
              onMomentumScrollEnd={(e) => {
                const offX = e.nativeEvent.contentOffset.x;
                celebActiveIndex.current = Math.max(0, Math.min(Math.round(offX / CELEB_ITEM_SIZE), celebrationSliderList.length - 1));
              }}
              scrollEventThrottle={16}
            >
              {celebrationSliderList.map((celeb, idx) => {
                const inputRange = [
                  (idx - 1) * CELEB_ITEM_SIZE,
                  idx * CELEB_ITEM_SIZE,
                  (idx + 1) * CELEB_ITEM_SIZE,
                ];
                const scale = celebScrollX.interpolate({
                  inputRange,
                  outputRange: [0.90, 1.08, 0.90],
                  extrapolate: 'clamp',
                });
                const opacity = celebScrollX.interpolate({
                  inputRange,
                  outputRange: [0.82, 1, 0.82],
                  extrapolate: 'clamp',
                });
                const translateY = celebScrollX.interpolate({
                  inputRange,
                  outputRange: [4, -4, 4],
                  extrapolate: 'clamp',
                });

                return (
                  <Animated.View
                    key={`celeb-anim-${celeb.id}-${idx}`}
                    style={{
                      width: CELEB_CARD_WIDTH,
                      marginHorizontal: CELEB_CARD_MARGIN / 2,
                      transform: [{ scale }, { translateY }],
                      opacity,
                    }}
                  >
                    <TouchableOpacity
                      style={styles.celebOccasionCardAnimated}
                      onPress={() =>
                        router.push({
                          pathname: '/subcategories',
                          params: {
                            celebration: celeb.id,
                            title: celeb.label,
                            categoryId: (celeb as any).isAdminCategory ? celeb.id : undefined,
                          },
                        })
                      }
                      activeOpacity={0.9}
                    >
                      <Image
                        source={getCelebrationImageSource(celeb)}
                        style={styles.celebCardImageAnimated}
                        resizeMode="cover"
                      />
                      <View style={styles.celebCardOverlayAnimated} />

                      {/* Top Occasion Pill */}
                      <View style={styles.celebCardBadge}>
                        <Text style={styles.celebCardBadgeText}>{celeb.icon} {celeb.label.toUpperCase()}</Text>
                      </View>

                      {/* Bottom Card Title & Action */}
                      <View style={styles.celebCardTextContainerAnimated}>
                        <Text style={styles.celebCardTitleAnimated} numberOfLines={1}>{celeb.label}</Text>
                        <View style={styles.celebCardActionRow}>
                          <Text style={styles.celebCardActionText}>Explore Category</Text>
                          <ChevronRight size={11} color="#f43f5e" />
                        </View>
                      </View>
                    </TouchableOpacity>
                  </Animated.View>
                );
              })}
            </Animated.ScrollView>
          </View>

          {/* ============================================================== */}
          {/* 2. SECTION: PREMIUM VENUES                                     */}
          {/* ============================================================== */}
          <View style={{ marginTop: 12 }}>
            <View style={styles.sectionHeaderRow}>
              <View>
                <View style={[styles.secCustomTagPill, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
                  <Text style={[styles.secCustomTagText, { color: '#166534' }]}>🏛️ LUXURY BANQUETS & RESORTS</Text>
                </View>
                <Text style={styles.sectionTitle}>Premium Venues</Text>
                <Text style={styles.sectionSubtitle}>AC banquets, heritage palaces & grand open lawns</Text>
              </View>
              <TouchableOpacity
                style={styles.viewAllRow}
                onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: 'Venues' } })}
                activeOpacity={0.7}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <ChevronRight size={14} color="#e11d48" />
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              nestedScrollEnabled={true}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {liveVenues.map((venue: any) => {
                const isLiked = likedIds.includes(venue.id);
                return (
                  <View key={venue.id} style={styles.horizontalCard}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => handleOpenDetail(venue)}
                      style={styles.cardImageContainer}
                    >
                      {(() => {
                        const { uri, source, isVendorPhoto } = getItemCelebrationPhoto(venue);
                        return (
                          <>
                            <Image source={uri ? { uri } : source} style={styles.cardImage} />
                            <HappylokamWatermark size="small" showCenterCurated={!isVendorPhoto} />
                          </>
                        );
                      })()}
                      <View style={styles.cardImageOverlay} />

                      <View style={styles.cardVerifiedPill}>
                        <ShieldCheck size={10} color="#059669" />
                        <Text style={styles.cardVerifiedText}>Verified</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.likeBtn}
                        onPress={() => toggleLike(venue)}
                        activeOpacity={0.8}
                      >
                        <Heart
                          size={15}
                          color={isLiked ? '#e11d48' : '#475569'}
                          fill={isLiked ? '#e11d48' : 'transparent'}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>

                    <View style={styles.cardContent}>
                      <TouchableOpacity onPress={() => handleOpenDetail(venue)} activeOpacity={0.85}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {venue.title || venue.name}
                        </Text>
                      </TouchableOpacity>
                      <View style={styles.locationRow}>
                        <MapPin size={12} color="#94a3b8" style={{ marginRight: 3 }} />
                        <Text style={styles.locationText} numberOfLines={1}>
                          {venue.location || venue.city || 'India'}
                        </Text>
                      </View>

                      {(venue.capacity || venue.maxGuests) ? (
                        <View style={styles.cardCapacityRow}>
                          <View style={styles.cardCapacityBadge}>
                            <Users size={11} color="#2563eb" style={{ marginRight: 4 }} />
                            <Text style={styles.cardCapacityText}>
                              {venue.minGuests
                                ? `${venue.minGuests} – ${venue.capacity || venue.maxGuests} Guests`
                                : `Up to ${venue.capacity || venue.maxGuests} Guests`}
                            </Text>
                          </View>
                        </View>
                      ) : null}

                      <View style={styles.cardFooter}>
                        <View style={styles.typePill}>
                          <Text style={styles.typePillText}>{venue.type || 'Venue'}</Text>
                        </View>
                        <View style={styles.priceContainer}>
                          <Text style={styles.startsAtText}>Starts at</Text>
                          <Text style={styles.priceValue}>
                            {typeof venue.price === 'number' ? `₹${venue.price.toLocaleString('en-IN')}` : venue.price}
                          </Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={styles.cardBookNowBtn}
                        onPress={() => handleBookNow(venue)}
                        activeOpacity={0.85}
                      >
                        <Calendar size={13} color="#ffffff" />
                        <Text style={styles.cardBookNowText}>Reserve Venue</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>

          {/* ============================================================== */}
          {/* 3. SECTION: PREMIUM CATERING                                   */}
          {/* ============================================================== */}
          <View style={{ marginTop: 22 }}>
            <View style={styles.sectionHeaderRow}>
              <View>
                <View style={[styles.secCustomTagPill, { backgroundColor: '#fef3c7', borderColor: '#fde68a' }]}>
                  <Text style={[styles.secCustomTagText, { color: '#b45309' }]}>🍛 GOURMET FEASTS & BUFFETS</Text>
                </View>
                <Text style={styles.sectionTitle}>Premium Catering</Text>
                <Text style={styles.sectionSubtitle}>Royal live tandoor, pure veg satvik & grand buffets</Text>
              </View>
              <TouchableOpacity
                style={styles.viewAllRow}
                onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: 'Catering' } })}
                activeOpacity={0.7}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <ChevronRight size={14} color="#e11d48" />
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              nestedScrollEnabled={true}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {liveCatering.map((cater: any) => {
                const isLiked = likedIds.includes(cater.id);
                return (
                  <View key={cater.id} style={styles.horizontalCard}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => handleOpenDetail(cater)}
                      style={styles.cardImageContainer}
                    >
                      {(() => {
                        const { uri, source, isVendorPhoto } = getItemCelebrationPhoto(cater);
                        return (
                          <>
                            <Image source={uri ? { uri } : source} style={styles.cardImage} />
                            <HappylokamWatermark size="small" showCenterCurated={!isVendorPhoto} />
                          </>
                        );
                      })()}
                      <View style={styles.cardImageOverlay} />

                      <View style={styles.cardVerifiedPill}>
                        <ShieldCheck size={10} color="#059669" />
                        <Text style={styles.cardVerifiedText}>Verified</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.likeBtn}
                        onPress={() => toggleLike(cater)}
                        activeOpacity={0.8}
                      >
                        <Heart
                          size={15}
                          color={isLiked ? '#e11d48' : '#475569'}
                          fill={isLiked ? '#e11d48' : 'transparent'}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>

                    <View style={styles.cardContent}>
                      <TouchableOpacity onPress={() => handleOpenDetail(cater)} activeOpacity={0.85}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {cater.title || cater.name}
                        </Text>
                      </TouchableOpacity>
                      <View style={styles.locationRow}>
                        <MapPin size={12} color="#94a3b8" style={{ marginRight: 3 }} />
                        <Text style={styles.locationText} numberOfLines={1}>
                          {cater.location || cater.city || 'India'}
                        </Text>
                      </View>

                      {(cater.minGuests || cater.maxGuests || cater.capacity) ? (
                        <View style={styles.cardCapacityRow}>
                          <View style={styles.cardCapacityBadge}>
                            <Users size={11} color="#d97706" style={{ marginRight: 4 }} />
                            <Text style={[styles.cardCapacityText, { color: '#b45309' }]}>
                              {cater.minGuests ? `${cater.minGuests} – ${cater.maxGuests || cater.capacity} Guests` : `Up to ${cater.capacity} Guests`}
                            </Text>
                          </View>
                        </View>
                      ) : null}

                      <View style={styles.cardFooter}>
                        <View style={[styles.typePill, { backgroundColor: '#fef3c7' }]}>
                          <Text style={[styles.typePillText, { color: '#b45309' }]}>Gourmet Feast</Text>
                        </View>
                        <View style={styles.priceContainer}>
                          <Text style={styles.startsAtText}>From</Text>
                          <Text style={styles.priceValue}>
                            {typeof cater.price === 'number' ? `₹${cater.price.toLocaleString('en-IN')}` : cater.price}
                          </Text>
                          <Text style={styles.priceUnitLabel}>/ plate</Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={styles.cardBookNowBtn}
                        onPress={() => handleBookNow(cater)}
                        activeOpacity={0.85}
                      >
                        <Calendar size={13} color="#ffffff" />
                        <Text style={styles.cardBookNowText}>Reserve Menu</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>

          {/* ============================================================== */}
          {/* 4. SECTION: PREMIUM MEHNDI ARTISTS                             */}
          {/* ============================================================== */}
          <View style={{ marginTop: 22 }}>
            <View style={styles.sectionHeaderRow}>
              <View>
                <View style={[styles.secCustomTagPill, { backgroundColor: '#fdf2f8', borderColor: '#fbcfe8' }]}>
                  <Text style={[styles.secCustomTagText, { color: '#be185d' }]}>🌿 BRIDAL HENNA & ART</Text>
                </View>
                <Text style={styles.sectionTitle}>Premium Mehndi Artists</Text>
                <Text style={styles.sectionSubtitle}>Celebrity bridal henna, organic cones & Arabic art</Text>
              </View>
              <TouchableOpacity
                style={styles.viewAllRow}
                onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: 'Mehndi' } })}
                activeOpacity={0.7}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <ChevronRight size={14} color="#e11d48" />
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              nestedScrollEnabled={true}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {liveMehndi.map((mehndi: any) => {
                const isLiked = likedIds.includes(mehndi.id);
                return (
                  <View key={mehndi.id} style={styles.horizontalCard}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => handleOpenDetail(mehndi)}
                      style={styles.cardImageContainer}
                    >
                      {(() => {
                        const { uri, source, isVendorPhoto } = getItemCelebrationPhoto(mehndi);
                        return (
                          <>
                            <Image source={uri ? { uri } : source} style={styles.cardImage} />
                            <HappylokamWatermark size="small" showCenterCurated={!isVendorPhoto} />
                          </>
                        );
                      })()}
                      <View style={styles.cardImageOverlay} />

                      <View style={styles.cardVerifiedPill}>
                        <ShieldCheck size={10} color="#059669" />
                        <Text style={styles.cardVerifiedText}>Verified Artist</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.likeBtn}
                        onPress={() => toggleLike(mehndi)}
                        activeOpacity={0.8}
                      >
                        <Heart
                          size={15}
                          color={isLiked ? '#e11d48' : '#475569'}
                          fill={isLiked ? '#e11d48' : 'transparent'}
                        />
                      </TouchableOpacity>
                    </TouchableOpacity>

                    <View style={styles.cardContent}>
                      <TouchableOpacity onPress={() => handleOpenDetail(mehndi)} activeOpacity={0.85}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {mehndi.title || mehndi.name}
                        </Text>
                      </TouchableOpacity>
                      <View style={styles.locationRow}>
                        <MapPin size={12} color="#94a3b8" style={{ marginRight: 3 }} />
                        <Text style={styles.locationText} numberOfLines={1}>
                          {mehndi.location || mehndi.city || 'India'}
                        </Text>
                      </View>

                      <View style={styles.cardCelebRow}>
                        <View style={[styles.cardCelebBadge, { backgroundColor: '#fdf2f8', borderColor: '#fbcfe8' }]}>
                          <Text style={[styles.cardCelebText, { color: '#be185d' }]}>🌿 100% Organic Henna</Text>
                        </View>
                      </View>

                      <View style={styles.cardFooter}>
                        <View style={[styles.typePill, { backgroundColor: '#fce7f3' }]}>
                          <Text style={[styles.typePillText, { color: '#be185d' }]}>Bridal Henna</Text>
                        </View>
                        <View style={styles.priceContainer}>
                          <Text style={styles.startsAtText}>From</Text>
                          <Text style={styles.priceValue}>
                            {typeof mehndi.price === 'number' ? `₹${mehndi.price.toLocaleString('en-IN')}` : mehndi.price}
                          </Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={styles.cardBookNowBtn}
                        onPress={() => handleBookNow(mehndi)}
                        activeOpacity={0.85}
                      >
                        <Calendar size={13} color="#ffffff" />
                        <Text style={styles.cardBookNowText}>Book Mehndi Artist</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>

          {/* ========================================== */}
          {/* ML RECOMMENDATIONS: RECOMMENDED FOR YOU    */}
          {/* ========================================== */}
          {recommendations.length > 0 && (
            <View style={{ marginTop: 22 }}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <View style={[styles.secCustomTagPill, { backgroundColor: '#fef3c7', borderColor: '#fde68a' }]}>
                    <Text style={[styles.secCustomTagText, { color: '#b45309' }]}>✨ AI CURATED FOR YOU</Text>
                  </View>
                  <Text style={styles.sectionTitle}>Recommended For You</Text>
                  <Text style={styles.sectionSubtitle}>Personalized based on your celebration style</Text>
                </View>
                <TouchableOpacity
                  style={styles.viewAllRow}
                  onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: 'All' } })}
                  activeOpacity={0.7}
                >
                  <Text style={styles.viewAllText}>Explore All</Text>
                  <ChevronRight size={14} color="#e11d48" />
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {recommendations.map((rec) => {
                  const it = rec.item;
                  const isLiked = likedIds.includes(it.id);
                  return (
                    <View key={`rec-${it.id}`} style={styles.horizontalCard}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => handleOpenDetail(it)}
                        style={styles.cardImageContainer}
                      >
                        {(() => {
                          const { uri, source, isVendorPhoto } = getItemCelebrationPhoto(it);
                          return (
                            <>
                              <Image source={uri ? { uri } : source} style={styles.cardImage} />
                              <HappylokamWatermark size="small" showCenterCurated={!isVendorPhoto} />
                            </>
                          );
                        })()}
                        <View style={styles.cardImageOverlay} />

                        {/* Match Score Badge */}
                        <View style={styles.recMatchScoreBadge}>
                          <Sparkles size={10} color="#ffffff" />
                          <Text style={styles.recMatchScoreText}>{rec.matchScore}% Match</Text>
                        </View>

                        {/* Verified Partner Badge */}
                        <View style={styles.cardVerifiedPill}>
                          <ShieldCheck size={10} color="#059669" />
                          <Text style={styles.cardVerifiedText}>Verified</Text>
                        </View>

                        <TouchableOpacity
                          style={styles.likeBtn}
                          onPress={() => toggleLike(it)}
                          activeOpacity={0.8}
                        >
                          <Heart
                            size={15}
                            color={isLiked ? '#e11d48' : '#475569'}
                            fill={isLiked ? '#e11d48' : 'transparent'}
                          />
                        </TouchableOpacity>
                      </TouchableOpacity>

                      <View style={styles.cardContent}>
                        <TouchableOpacity activeOpacity={0.85} onPress={() => handleOpenDetail(it)}>
                          <Text style={styles.cardTitle} numberOfLines={1}>
                            {it.title}
                          </Text>
                          {it.location ? (
                            <View style={styles.locationRow}>
                              <MapPin size={12} color="#94a3b8" style={{ marginRight: 3 }} />
                              <Text style={styles.locationText} numberOfLines={1}>
                                {it.location}
                              </Text>
                            </View>
                          ) : null}
                        </TouchableOpacity>

                        {/* Capacity Badge */}
                        {((it as any).capacity || (it as any).maxGuests) ? (
                          <View style={styles.cardCapacityRow}>
                            <View style={styles.cardCapacityBadge}>
                              <Users size={11} color="#2563eb" style={{ marginRight: 4 }} />
                              <Text style={styles.cardCapacityText}>
                                {(it as any).minGuests
                                  ? `${(it as any).minGuests} – ${(it as any).capacity || (it as any).maxGuests} Guests`
                                  : `Up to ${(it as any).capacity || (it as any).maxGuests} Guests`}
                              </Text>
                            </View>
                          </View>
                        ) : null}

                        {/* XAI Recommendation Reason Pill */}
                        {rec.reasons.length > 0 && (
                          <View style={styles.recReasonPill}>
                            <Text style={styles.recReasonText} numberOfLines={1}>
                              {rec.reasons[0]}
                            </Text>
                          </View>
                        )}

                        <View style={styles.cardFooter}>
                          <View style={styles.typePill}>
                            <Text style={styles.typePillText}>{it.type || 'Celebration'}</Text>
                          </View>
                          <View style={styles.priceContainer}>
                            <Text style={styles.startsAtText}>From</Text>
                            <Text style={styles.priceValue}>
                              {typeof it.price === 'number' ? `₹${it.price.toLocaleString('en-IN')}` : it.price}
                            </Text>
                            <Text style={styles.priceUnitLabel}>
                              / {it.priceUnit || ((it as any).itemType === 'TICKET' ? 'pass' : (it as any).pricePerPlateVeg ? 'plate' : 'day')}
                            </Text>
                          </View>
                        </View>

                        <TouchableOpacity
                          style={styles.cardBookNowBtn}
                          onPress={() => handleBookNow(it)}
                          activeOpacity={0.85}
                        >
                          <Calendar size={13} color="#ffffff" />
                          <Text style={styles.cardBookNowText}>Reserve Experience</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* ========================================== */}
          {/* DYNAMIC ADMIN CUSTOM CATEGORIES            */}
          {/* ========================================== */}
          {adminCategories.length > 0 && (
            <View style={{ marginTop: 22 }}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <View style={styles.secCustomTagPill}>
                    <Text style={styles.secCustomTagText}>CURATED THEMES</Text>
                  </View>
                  <Text style={styles.sectionTitle}>Celebration Categories</Text>
                  <Text style={styles.sectionSubtitle}>Handpicked themes, catering & venues</Text>
                </View>
                <TouchableOpacity
                  style={styles.viewAllRow}
                  onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: 'All' } })}
                  activeOpacity={0.7}
                >
                  <Text style={styles.viewAllText}>View All</Text>
                  <ChevronRight size={14} color="#e11d48" />
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {adminCategories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={styles.catBannerCard}
                    activeOpacity={0.88}
                    onPress={() =>
                      router.push({
                        pathname: '/(tabs)/explore',
                        params: { category: cat.name },
                      })
                    }
                  >
                    {(() => {
                      const catPhoto = resolvePhotoUri(cat.image);
                      return catPhoto ? (
                        <Image source={{ uri: catPhoto }} style={styles.catBannerImg} />
                      ) : (
                        <View style={[styles.catBannerImg as any, { backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center' }]}>
                          <Sparkles size={24} color="#fda4af" />
                        </View>
                      );
                    })()}
                    <View style={styles.catBannerOverlay} />
                    {cat.tag && (
                      <View style={styles.catTagBadge}>
                        <Text style={styles.catTagBadgeText}>{cat.tag}</Text>
                      </View>
                    )}
                    <View style={styles.catBannerContent}>
                      <Text style={styles.catBannerTitle} numberOfLines={1}>{cat.name}</Text>
                      <Text style={styles.catBannerSub}>
                        {cat.items?.length ? `${cat.items.length} Celebration Items` : 'Explore Collection'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}



          {/* ========================================== */}
          {/* DYNAMIC ADMIN CUSTOM SECTIONS              */}
          {/* ========================================== */}
          {adminSections.map((sec) => (
            <View key={sec.id} style={{ marginTop: 22 }}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  {sec.tag && (
                    <View style={styles.secCustomTagPill}>
                      <Text style={styles.secCustomTagText}>{sec.tag}</Text>
                    </View>
                  )}
                  <Text style={styles.sectionTitle}>{sec.title}</Text>
                  <Text style={styles.sectionSubtitle}>{sec.subtitle}</Text>
                </View>
                <TouchableOpacity
                  style={styles.viewAllRow}
                  onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: sec.title } })}
                  activeOpacity={0.7}
                >
                  <Text style={styles.viewAllText}>View All</Text>
                  <ChevronRight size={14} color="#e11d48" />
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {sec.items.map((it) => {
                  const isLiked = likedIds.includes(it.id);
                  return (
                    <View key={it.id} style={styles.horizontalCard}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => handleOpenDetail(it)}
                        style={styles.cardImageContainer}
                      >
                        {(() => {
                          const { uri, source, isVendorPhoto } = getItemCelebrationPhoto(it);
                          return (
                            <>
                              <Image source={uri ? { uri } : source} style={styles.cardImage} />
                              <HappylokamWatermark size="small" showCenterCurated={!isVendorPhoto} />
                            </>
                          );
                        })()}
                        <View style={styles.cardImageOverlay} />

                        {/* Verified Partner Badge */}
                        <View style={styles.cardVerifiedPill}>
                          <ShieldCheck size={10} color="#059669" />
                          <Text style={styles.cardVerifiedText}>Verified</Text>
                        </View>

                        {it.cornerTag ? (
                          <View style={styles.cardCornerTagBadge}>
                            <Text style={styles.cardCornerTagText}>{it.cornerTag.toUpperCase()}</Text>
                          </View>
                        ) : null}

                        <TouchableOpacity
                          style={styles.likeBtn}
                          onPress={() => toggleLike(it)}
                          activeOpacity={0.8}
                        >
                          <Heart
                            size={15}
                            color={isLiked ? '#e11d48' : '#475569'}
                            fill={isLiked ? '#e11d48' : 'transparent'}
                          />
                        </TouchableOpacity>
                      </TouchableOpacity>

                      <View style={styles.cardContent}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => handleOpenDetail(it)}
                        >
                          <Text style={styles.cardTitle} numberOfLines={1}>
                            {it.title}
                          </Text>
                          {it.location && (
                            <View style={styles.locationRow}>
                              <MapPin size={12} color="#94a3b8" style={{ marginRight: 3 }} />
                              <Text style={styles.locationText} numberOfLines={1}>
                                {it.location}
                              </Text>
                              {userCoords && it.latitude && it.longitude ? (
                                <Text style={styles.distanceInlineText}>
                                  • {formatDistance(calculateDistanceKm(userCoords.latitude, userCoords.longitude, it.latitude, it.longitude))}
                                </Text>
                              ) : null}
                            </View>
                          )}
                        </TouchableOpacity>

                        {/* Capacity Badge in Items Bar */}
                        {(it.capacity || it.maxGuests) ? (
                          <View style={styles.cardCapacityRow}>
                            <View style={styles.cardCapacityBadge}>
                              <Users size={11} color="#2563eb" style={{ marginRight: 4 }} />
                              <Text style={styles.cardCapacityText}>
                                {it.minGuests
                                  ? `${it.minGuests} – ${it.capacity || it.maxGuests} Guests`
                                  : `Up to ${it.capacity || it.maxGuests} Guests`}
                              </Text>
                            </View>
                          </View>
                        ) : null}

                        {/* Celebration Types Pills */}
                        {it.supportedCelebrations && it.supportedCelebrations.length > 0 ? (
                          <View style={styles.cardCelebRow}>
                            {it.supportedCelebrations.slice(0, 3).map((celeb: string) => {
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

                        <View style={styles.cardFooter}>
                          <View style={[styles.typePill, { backgroundColor: it.itemType === 'TICKET' ? '#fef3c7' : '#e0e7ff' }]}>
                            <Text style={[styles.typePillText, { color: it.itemType === 'TICKET' ? '#b45309' : '#3730a3' }]}>
                              {it.itemType === 'TICKET' ? '🎫 TICKET' : '📅 BOOKING'}
                            </Text>
                          </View>
                          <View style={styles.priceContainer}>
                            <Text style={styles.startsAtText}>{it.itemType === 'TICKET' ? 'Per Ticket' : 'From'}</Text>
                            <Text style={styles.priceValue}>
                              {typeof it.price === 'number' ? `₹${it.price.toLocaleString('en-IN')}` : it.price}
                            </Text>
                            <Text style={styles.priceUnitLabel}>
                              / {it.priceUnit || ((it as any).itemType === 'TICKET' ? 'pass' : (it as any).pricePerPlateVeg ? 'plate' : 'day')}
                            </Text>
                          </View>
                        </View>

                        {/* Direct "Book / Get Ticket" Button */}
                        <TouchableOpacity
                          style={styles.cardBookNowBtn}
                          onPress={() => handleBookNow(it)}
                          activeOpacity={0.85}
                        >
                          {it.itemType === 'TICKET' ? <Ticket size={13} color="#ffffff" /> : <Calendar size={13} color="#ffffff" />}
                          <Text style={styles.cardBookNowText}>
                            {it.itemType === 'TICKET' ? 'Get Ticket Pass' : 'Reserve Booking'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          ))}



          {/* ========================================== */}
          {/* HORIZONTAL SECTION: CURATED PACKAGES      */}
          {/* ========================================== */}
          {packages.length > 0 && (
            <View style={{ marginTop: 22 }}>
              <View style={styles.sectionHeaderRow}>
                <View>
                  <Text style={styles.sectionTitle}>Curated Packages</Text>
                  <Text style={styles.sectionSubtitle}>All-inclusive celebrations</Text>
                </View>
                <TouchableOpacity
                  style={styles.viewAllRow}
                  onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: 'Packages' } })}
                  activeOpacity={0.7}
                >
                  <Text style={styles.viewAllText}>View All</Text>
                  <ChevronRight size={14} color="#e11d48" />
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {packages.map((pkg) => {
                  const isLiked = likedIds.includes(pkg.id);
                  return (
                    <View key={pkg.id} style={styles.horizontalCard}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => handleOpenDetail(pkg)}
                        style={styles.cardImageContainer}
                      >
                        {(() => {
                          const { uri, source, isVendorPhoto } = getItemCelebrationPhoto(pkg);
                          return (
                            <>
                              <Image source={uri ? { uri } : source} style={styles.cardImage} />
                              <HappylokamWatermark size="small" showCenterCurated={!isVendorPhoto} />
                            </>
                          );
                        })()}
                        <View style={styles.cardImageOverlay} />

                        {/* Verified Partner Badge */}
                        <View style={styles.cardVerifiedPill}>
                          <ShieldCheck size={10} color="#059669" />
                          <Text style={styles.cardVerifiedText}>Verified</Text>
                        </View>

                        <TouchableOpacity
                          style={styles.likeBtn}
                          onPress={() => toggleLike(pkg)}
                          activeOpacity={0.8}
                        >
                          <Heart
                            size={15}
                            color={isLiked ? '#e11d48' : '#475569'}
                            fill={isLiked ? '#e11d48' : 'transparent'}
                          />
                        </TouchableOpacity>
                      </TouchableOpacity>

                      <View style={styles.cardContent}>
                        <TouchableOpacity onPress={() => handleOpenDetail(pkg)} activeOpacity={0.85}>
                          <Text style={styles.cardTitle} numberOfLines={1}>
                            {pkg.title}
                          </Text>
                        </TouchableOpacity>
                        <Text style={styles.tagsText} numberOfLines={1}>
                          {pkg.tags.join(' • ')}
                        </Text>

                        <View style={styles.cardFooter}>
                          <View style={styles.typePill}>
                            <Text style={styles.typePillText}>{pkg.type}</Text>
                          </View>
                          <View style={styles.priceContainer}>
                            <Text style={styles.startsAtText}>Starts at</Text>
                            <Text style={styles.priceValue}>{pkg.price}</Text>
                          </View>
                        </View>

                        {/* Direct "Book Now" Button */}
                        <TouchableOpacity
                          style={styles.cardBookNowBtn}
                          onPress={() => handleBookNow(pkg)}
                          activeOpacity={0.85}
                        >
                          <Ticket size={13} color="#ffffff" />
                          <Text style={styles.cardBookNowText}>Book Now</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Empty state when no sections exist yet */}
          {adminSections.length === 0 && venues.length === 0 && packages.length === 0 && (
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
              <Sparkles size={40} color="#e11d48" />
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#0f172a', marginTop: 14 }}>
                Welcome to happylokam
              </Text>
              <Text style={{ fontSize: 13, color: '#64748b', textAlign: 'center', marginTop: 6, lineHeight: 18 }}>
                New celebrations, curated themes, and venue passes verified by happylokam Support will appear here live.
              </Text>
              <TouchableOpacity
                style={{ marginTop: 18, backgroundColor: '#e11d48', paddingHorizontal: 22, paddingVertical: 10, borderRadius: 20 }}
                onPress={onRefresh}
                activeOpacity={0.85}
              >
                <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 13 }}>Refresh Feed 🔄</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Review Booking / Payment Modal */}
        <PaymentModal
          visible={!!checkoutItem}
          item={checkoutItem}
          onClose={() => setCheckoutItem(null)}
          onSuccess={() => {
            setCheckoutItem(null);
            router.push('/(tabs)/bookings');
          }}
        />

        {/* Sidebar Drawer */}
        <SidebarDrawer
          visible={isSidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpenWallet={() => setWalletOpen(true)}
          user={{
            name: (userProfile?.name || 'Guest User').replace(' ✨', ''),
            email: userProfile?.email || '',
          }}
        />

        {/* Wallet Modal */}
        <WalletModal
          visible={isWalletOpen}
          onClose={() => setWalletOpen(false)}
          balance={userProfile?.balance || 0}
        />

        {/* Admin Section Manager Modal */}
        <AdminSectionModal
          visible={isAdminModalOpen}
          sections={adminSections}
          onClose={() => setIsAdminModalOpen(false)}
          onSectionsUpdated={(updated) => setAdminSections(updated)}
          onCategoriesUpdated={(updated) => setAdminCategories(updated)}
          onHeroSlidesUpdated={(updated) => setSlides(updated)}
        />

        {/* Advanced Filter Modal from Home Search */}
        <AdvancedFilterModal
          visible={isFilterModalOpen}
          filters={homeFilters}
          totalMatches={adminSections.flatMap((s) => s.items || []).length + venues.length + packages.length}
          onClose={() => setIsFilterModalOpen(false)}
          onApply={(applied) => {
            setHomeFilters(applied);
            setIsFilterModalOpen(false);
            router.push({
              pathname: '/(tabs)/explore',
              params: {
                category: applied.category !== 'All' ? applied.category : undefined,
                priceRange: applied.priceRange !== 'all' ? applied.priceRange : undefined,
                sortBy: applied.sortBy !== 'featured' ? applied.sortBy : undefined,
                minRating: applied.minRating > 0 ? String(applied.minRating) : undefined,
                city: applied.city !== 'All' ? applied.city : undefined,
                capacity: applied.capacity !== 'all' ? applied.capacity : undefined,
                amenities: applied.amenities.length > 0 ? applied.amenities.join(',') : undefined,
                search: searchQuery.trim() || undefined,
              },
            });
          }}
          onReset={() => setHomeFilters(DEFAULT_FILTERS)}
        />

        {/* Location Selector Modal */}
        <Modal
          visible={isLocationModalOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setIsLocationModalOpen(false)}
        >
          <View style={styles.locModalOverlay}>
            <View style={styles.locModalContent}>
              <View style={styles.locModalHeader}>
                <View>
                  <Text style={styles.locModalTitle}>Select Your Location</Text>
                  <Text style={styles.locModalSubtitle}>Choose GPS detection or select your city</Text>
                </View>
                <TouchableOpacity onPress={() => setIsLocationModalOpen(false)} style={styles.locModalClose}>
                  <X size={18} color="#64748b" />
                </TouchableOpacity>
              </View>

              {/* GPS Auto-Detect Button */}
              <TouchableOpacity
                style={styles.gpsDetectBtn}
                onPress={handleDetectGps}
                disabled={detectingGps}
                activeOpacity={0.85}
              >
                <Navigation size={18} color="#ffffff" />
                {detectingGps ? (
                  <ActivityIndicator size="small" color="#ffffff" style={{ marginLeft: 8 }} />
                ) : (
                  <Text style={styles.gpsDetectBtnText}>Detect Location via GPS</Text>
                )}
              </TouchableOpacity>

              <Text style={styles.locDividerText}>OR SELECT MANUALLY</Text>

              <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
                <View style={styles.cityGrid}>
                  {CITIES_LIST.map((city) => {
                    const isSelected = selectedCity === city;
                    return (
                      <TouchableOpacity
                        key={city}
                        style={[styles.cityItem, isSelected && styles.cityItemActive]}
                        onPress={() => handleSelectCity(city)}
                        activeOpacity={0.75}
                      >
                        <MapPin size={14} color={isSelected ? '#ffffff' : '#e11d48'} />
                        <Text style={[styles.cityItemText, isSelected && styles.cityItemTextActive]}>
                          {city}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Premium Exit Confirmation Modal */}
        <CelebrationDialog
          visible={showExitDialog}
          type="exit"
          badgeText="EXIT APPLICATION"
          title="Leaving happylokam? 🏰"
          message="Are you sure you want to exit the application, or would you like to stay and continue exploring grand venues and celebration passes?"
          confirmText="Exit App"
          cancelText="Stay & Explore ✨"
          onConfirm={() => BackHandler.exitApp()}
          onCancel={() => setShowExitDialog(false)}
        />

        {/* Sarah AI Luxury Concierge */}
        <SarahAiModal
          visible={isSarahModalOpen}
          onClose={() => setIsSarahModalOpen(false)}
          userCity={selectedCity}
        />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc', // Slate-50
  },
  scrollContent: {
    flexGrow: 1,
  },

  // Hero Section
  cleanTopHeader: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 18,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    zIndex: 30,
  },
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerCenterCol: {
    alignItems: 'center',
    gap: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#e11d48',
    letterSpacing: -0.5,
  },
  brandAccent: {
    color: '#e11d48',
  },
  cleanLocationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff1f2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ffe4e6',
    gap: 4,
    maxWidth: 160,
  },
  cleanLocationText: {
    color: '#0f172a',
    fontSize: 11,
    fontWeight: '700',
  },
  cleanSignInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#e11d48',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  cleanSignInText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  cleanUserBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cleanUserAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cleanUserText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '800',
  },
  sarahHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 16,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  sarahHeaderAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sarahHeaderAvatarText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
  },
  sarahHeaderBtnText: {
    color: '#e11d48',
    fontSize: 11,
    fontWeight: '800',
  },
  cleanBellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    position: 'relative',
  },

  // Animated Celebrations Showcase
  celebOccasionCardAnimated: {
    height: 235,
    borderRadius: 24,
    backgroundColor: '#0f172a',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 7,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  celebCardImageAnimated: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  celebCardOverlayAnimated: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.32)',
  },
  celebCardBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  celebCardBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  celebCardTextContainerAnimated: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    zIndex: 10,
  },
  celebCardTitleAnimated: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.3,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  celebCardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  celebCardActionText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fda4af',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  heroBanner: {
    width: '100%',
    backgroundColor: '#0f172a',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
    position: 'relative',
  },
  heroImage: {
    ...(StyleSheet.absoluteFill as any),
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroDarkOverlay: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
  },
  heroRadialVignette: {
    display: 'none',
  },
  heroBottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 250,
    backgroundColor: 'transparent',
  },
  integratedHeader: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
  },
  menuBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  locationHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    gap: 5,
    maxWidth: width * 0.4,
  },
  locationHeaderBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  locModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  locModalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  locModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  locModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  locModalSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  locModalClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsDetectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e11d48',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    marginBottom: 16,
  },
  gpsDetectBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  locDividerText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 12,
    textAlign: 'center',
  },
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 20,
  },
  cityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  cityItemActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  cityItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  cityItemTextActive: {
    color: '#ffffff',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  userHeaderAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userHeaderBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  signInHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#e11d48',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  signInHeaderBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    position: 'relative',
  },
  bellAlertDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#e11d48',
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  heroNavBtnLeft: {
    position: 'absolute',
    left: 12,
    top: '46%',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  heroNavBtnRight: {
    position: 'absolute',
    right: 12,
    top: '46%',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  heroPaginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  heroDot: {
    height: 5,
    width: 7,
    borderRadius: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  heroDotActive: {
    width: 24,
    backgroundColor: '#ffffff',
  },
  heroCounterBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    marginLeft: 6,
  },
  heroCounterText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
  heroContentBox: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    zIndex: 15,
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(225, 29, 72, 0.95)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    gap: 5,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(254, 205, 211, 0.3)',
  },
  featuredBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 27,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.5,
    lineHeight: 33,
    marginBottom: 6,
    textShadowColor: 'rgba(0, 0, 0, 0.65)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  heroSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  heroArrowCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Overlapping Search
  searchContainer: {
    paddingHorizontal: 20,
    marginTop: -24,
    zIndex: 30,
    marginBottom: 20,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  searchIconBox: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  filterBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    position: 'relative',
  },
  filterBtnActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#0f172a',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
  suggestionsContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 8,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  suggestionsHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  suggestionsCloseText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  noSuggestionRow: {
    padding: 16,
    alignItems: 'center',
  },
  noSuggestionText: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  suggestionThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  suggestionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  suggestionSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  suggestionPriceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  suggestionPriceText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#e11d48',
  },
  seeAllExploreBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff1f2',
  },
  seeAllExploreBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#e11d48',
  },

  // Quick Categories
  quickCatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 22,
  },
  quickCatItem: {
    alignItems: 'center',
    gap: 6,
  },
  quickCatIconBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  quickCatName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },

  // Admin Banner
  adminBannerContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  adminBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  adminIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminBannerTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ffffff',
  },
  adminBannerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
    marginTop: 1,
  },
  adminAddPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 4,
  },
  adminAddPillText: {
    color: '#e11d48',
    fontSize: 12,
    fontWeight: '900',
  },

  // Section Headers
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  secCustomTagPill: {
    backgroundColor: '#fff1f2',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  secCustomTagText: {
    color: '#e11d48',
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  viewAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingBottom: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#e11d48',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Celebration Occasions Showcase
  celebrationCardsScroll: {
    paddingHorizontal: 20,
    gap: 12,
    paddingBottom: 4,
  },
  celebOccasionCard: {
    width: 165,
    height: 225,
    borderRadius: 22,
    backgroundColor: '#0f172a',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  celebCardImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  celebCardOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 90,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  celebCardTextContainer: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    zIndex: 10,
  },
  celebCardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.2,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  celebIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#ffe4e6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  celebEmojiText: {
    fontSize: 22,
  },
  celebCardInfo: {
    width: '100%',
  },
  celebBadgeTag: {
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  celebBadgeTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  celebCardSub: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
  },

  // Service Ribbon
  serviceRibbonScroll: {
    paddingHorizontal: 20,
    gap: 10,
    paddingBottom: 4,
  },
  serviceRibbonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
    gap: 10,
    minWidth: 165,
    maxWidth: 210,
  },
  serviceChipIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceChipEmoji: {
    fontSize: 18,
  },
  serviceChipLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  serviceChipTagline: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 1,
  },

  // Verified Badge on Card Image
  cardVerifiedPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  cardVerifiedText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#059669',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  priceUnitLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
    marginLeft: 2,
  },

  // Horizontal Card
  horizontalList: {
    paddingHorizontal: 20,
    gap: 14,
    paddingBottom: 8,
  },
  horizontalCard: {
    width: 275,
    backgroundColor: '#ffffff',
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderTopColor: '#ffffff',
    overflow: 'hidden',
    shadowColor: '#090d16',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 7,
  },
  cardImageContainer: {
    width: '100%',
    height: 155,
    position: 'relative',
    backgroundColor: '#f1f5f9',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardImageOverlay: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: 'rgba(15, 23, 42, 0.15)',
  },
  likeBtn: {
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
  ratingBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0f172a',
  },
  cardContent: {
    padding: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  locationText: {
    fontSize: 11,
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
    marginBottom: 6,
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
    marginBottom: 8,
  },
  cardCelebBadge: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardCelebText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
  },
  tagsText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginBottom: 10,
  },
  typePill: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  typePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  startsAtText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '900',
    color: '#e11d48',
  },
  cardBookNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e11d48',
    paddingVertical: 9,
    borderRadius: 12,
    gap: 6,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  cardBookNowText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: -0.1,
  },
  cardCornerTagBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#dc2626',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    zIndex: 10,
    elevation: 3,
    shadowColor: '#dc2626',
    shadowOpacity: 0.35,
    shadowRadius: 4,
  },
  cardCornerTagText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cityPillScroll: {
    marginTop: 10,
    flexDirection: 'row',
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cityChipActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  cityChipText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  cityChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  catBannerCard: {
    width: 170,
    height: 120,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    marginRight: 12,
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  catBannerImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  catBannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  catTagBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#e11d48',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  catTagBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  catBannerContent: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
  },
  catBannerTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  catBannerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
  },
  mlSectionContainer: {
    marginTop: 22,
    backgroundColor: '#f8fafc',
    paddingVertical: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  mlBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  mlBadgePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065f46',
    letterSpacing: 0.3,
  },
  mlFilterScroll: {
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  mlFilterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginRight: 8,
  },
  mlFilterChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  mlFilterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  mlFilterChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  mlMatchBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#059669',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    shadowColor: '#059669',
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
  mlMatchBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
  mlReasonPill: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  mlReasonText: {
    fontSize: 10,
    color: '#334155',
    fontWeight: '600',
  },
  cardFavBtn: { position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(15,23,42,0.45)', alignItems: 'center', justifyContent: 'center' },
  cardCategory: { fontSize: 11, fontWeight: '700', color: '#e11d48', textTransform: 'uppercase' },
  cardBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 8 },
  recMatchScoreBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#e11d48',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  recMatchScoreText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#ffffff',
  },
  recReasonPill: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#dbeafe',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  recReasonText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#1d4ed8',
  },
});

