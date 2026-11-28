/**
 * Master Database Models & Seed Data for happylokam Celebration OS
 * Corresponds 1-to-1 with PostgreSQL database tables:
 * - HeroSlide (Hero Banners)
 * - Venue (Premium Venues)
 * - UpcomingEvent (Celebration Packages & Gate Passes)
 * - LokSafariPackage (Curated Expeditions)
 */

export interface DbHeroSlide {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  badge: string;
  gradient: string;
  ctaText?: string;
  ctaLink?: string;
}

export interface DbVenue {
  id: string;
  title: string;
  name?: string;
  location: string;
  price: string;
  rating: number;
  reviews?: number;
  image: string;
  type: string;
  category?: string;
  subCategory?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  mapUrl?: string;
  amenities?: string[];
  capacity?: number;
  minGuests?: number;
  maxGuests?: number;
  baseHallPrice?: number;
  pricePerPlateVeg?: number;
  pricePerPlateNonVeg?: number;
  pricePerGuest?: number;
  supportedCelebrations?: string[];
  celebrationPricing?: any;
  amenitiesPolicy?: any;
  addOnServices?: any[];
  customServices?: any[];
  packages?: any[];
  description?: string;
  images?: string[];
}

export interface DbPackage {
  id: string;
  title: string;
  tags: string[];
  price: string;
  rating: number;
  image: string;
  type: string;
  location?: string;
  time?: string;
  availableDates?: string;
  ticketTiers?: Record<string, number>;
}

export interface DbLokSafariItem {
  id: string;
  title: string;
  duration: string;
  price: string;
  difficulty: 'Easy' | 'Moderate' | 'Challenging' | 'Hard';
  rating: number;
  highlights: string[];
  image: string;
  type: string;
  location?: string;
}

export interface DbCategory {
  id: string;
  title: string;
  type: string;
  count: string;
  image: string;
  size: 'large' | 'small';
}

// 1. Hero Slides (Synchronized with HeroSlide table)
export const DB_HERO_SLIDES: DbHeroSlide[] = [
  {
    id: 'hero_birthday_throne',
    title: 'Grand Royal Birthday & Fiesta Themes',
    subtitle: 'Golden Royal Thrones, Balloon Arches & Live Magicians',
    image: 'hero_birthday_throne',
    badge: 'ROYAL BIRTHDAYS',
    gradient: 'from-pink-600 to-purple-800',
    ctaText: 'Book Birthday Theme',
    ctaLink: '/(tabs)/explore?category=Birthdays',
  },
  {
    id: 'hero_wedding_rings',
    title: 'Luxury Destination Weddings & Lakeside Palaces',
    subtitle: 'Sunset Lake Views, 200+ Valet Parking & Grand Entries',
    image: 'hero_wedding_rings',
    badge: 'DESTINATION PALACES',
    gradient: 'from-rose-500 to-amber-700',
    ctaText: 'View Palaces',
    ctaLink: '/(tabs)/explore?category=Weddings',
  },
  {
    id: 'hero_corporate_events',
    title: 'The Secret Behind Memorable Corporate Events',
    subtitle: 'Executive Summits, Luxury Banquets & 5-Star Gourmet Buffets',
    image: 'hero_corporate_events',
    badge: 'EXECUTIVE GATHERINGS',
    gradient: 'from-slate-900 to-amber-900',
    ctaText: 'Discover Packages',
    ctaLink: '/(tabs)/explore?category=Packages',
  },
  {
    id: 'hero_vedic_vivah',
    title: 'Traditional Vedic Vivah & Sacred Mandaps',
    subtitle: 'Certified Vedic Pandits, Sacred Havan & Bespoke Mandaps',
    image: 'hero_vedic_vivah',
    badge: 'ROYAL VEDIC CELEBRATION',
    gradient: 'from-amber-600 to-rose-700',
    ctaText: 'Explore Weddings',
    ctaLink: '/(tabs)/explore?category=Weddings',
  },
];

// 2. Premium Venues (Synchronized with Venue & PartnerService tables)
export const DB_VENUES: DbVenue[] = [];

// 3. Curated Packages & Events (Synchronized with UpcomingEvent table)
export const DB_PACKAGES: DbPackage[] = [];

// 4. LokSafari Curated Expeditions (Synchronized with LokSafariPackage table)
export const DB_LOKSAFARI_ITEMS: DbLokSafariItem[] = [];

// 5. Explore Categories Grid (Synchronized with Categories in Database & Curated Celebration Themes)
export const DB_CATEGORIES: DbCategory[] = [
  {
    id: 'cat_weddings',
    title: 'Weddings',
    type: 'Weddings',
    count: '',
    image: '',
    size: 'large',
  },
  {
    id: 'cat_wedding_themes',
    title: 'Wedding Themes',
    type: 'Wedding Themes',
    count: '',
    image: '',
    size: 'large',
  },
  {
    id: 'cat_wedding_offers',
    title: 'Wedding Offers',
    type: 'Wedding Offers',
    count: '',
    image: '',
    size: 'small',
  },
  {
    id: 'cat_birthday_themes',
    title: 'Birthday Themes',
    type: 'Birthday Themes',
    count: '',
    image: '',
    size: 'small',
  },
  {
    id: 'cat_birthdays',
    title: 'Birthdays',
    type: 'Birthdays',
    count: '',
    image: '',
    size: 'small',
  },
  {
    id: 'cat_catering',
    title: 'Catering',
    type: 'Catering',
    count: '',
    image: '',
    size: 'large',
  },
  {
    id: 'cat_baby_shower',
    title: 'Baby Shower',
    type: 'Baby Shower',
    count: '',
    image: '',
    size: 'small',
  },
  {
    id: 'cat_engagements',
    title: 'Engagements',
    type: 'Engagements',
    count: '',
    image: '',
    size: 'small',
  },
  {
    id: 'cat_office_events',
    title: 'Office Events',
    type: 'Office Events',
    count: '',
    image: '',
    size: 'large',
  },
  {
    id: 'cat_haldi_decor',
    title: 'Decor',
    type: 'Decor',
    count: '',
    image: '',
    size: 'small',
  },
  {
    id: 'cat_pandit',
    title: 'Pandit',
    type: 'Pandit',
    count: '',
    image: '',
    size: 'small',
  },
  {
    id: 'cat_photography',
    title: 'Photography',
    type: 'Photography',
    count: '',
    image: '',
    size: 'small',
  },
  {
    id: 'cat_venues',
    title: 'Venues',
    type: 'Venues',
    count: '',
    image: '',
    size: 'large',
  },
  {
    id: 'cat_loksafari',
    title: 'LokSafari',
    type: 'LokSafari',
    count: '',
    image: '',
    size: 'small',
  },
];


