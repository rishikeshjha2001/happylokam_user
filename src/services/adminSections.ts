import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from './api';
import RoomDatabase from './roomDatabase';

export interface AdminSectionItem {
  id: string;
  sectionId?: string;
  categoryId?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  cornerTag?: string;
  tag?: string;
  location?: string;
  mapUrl?: string;
  latitude?: number;
  longitude?: number;
  pricePerPlate?: number;
  pricePerPlateVeg?: number;
  pricePerPlateNonVeg?: number;
  pricePerGuest?: number;
  baseHallPrice?: number;
  minGuests?: number;
  maxGuests?: number;
  blackoutDates?: string[];
  advanceNoticeHours?: number;
  autoAccept?: boolean;
  type?: string;
  itemType: 'TICKET' | 'BOOKING';
  price: number;
  priceUnit?: string;
  availableDates?: string[];
  availableTimes?: string[];
  features?: string[];
  totalSlots?: number;
  capacity?: number;
  bookedSlots?: number;
  rating: number;
  reviews?: number;
  image: string;
  tags?: string[];
  description?: string;
  images?: string[];
  customServices?: any[];
  packages?: any[];
  supportedCelebrations?: string[];
  celebrationPricing?: Record<string, { baseHallPrice?: number; pricePerPlateVeg?: number; pricePerPlateNonVeg?: number }>;
  amenitiesPolicy?: any;
  addOnServices?: { id: string; name: string; price: number; description?: string }[];
  section?: {
    id: string;
    title: string;
    subtitle?: string;
  };
  category?: {
    id: string;
    name: string;
    image: string;
  };
}

export interface AdminCustomSection {
  id: string;
  title: string;
  subtitle?: string;
  tag?: string;
  order?: number;
  createdAt: string;
  items: AdminSectionItem[];
}

export interface AdminSubCategory {
  id: string;
  name: string;
  tagline?: string;
  image?: string;
  icon?: string;
  categoryKey?: string;
  order?: number;
}

export interface AdminCustomCategory {
  id: string;
  name: string;
  image: string;
  tag?: string;
  order?: number;
  createdAt: string;
  subCategories?: AdminSubCategory[];
  items: AdminSectionItem[];
}

const SECTIONS_STORAGE_KEY = '@happylokam_admin_custom_sections_v4';
const CATEGORIES_STORAGE_KEY = '@happylokam_admin_custom_categories_v4';

/**
 * Fetch Custom Sections from real backend API
 */
export async function getAdminCustomSections(): Promise<AdminCustomSection[]> {
  try {
    const res = await apiClient.get('/sections');
    if (res?.success && Array.isArray(res.data)) {
      await AsyncStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(res.data));
      return res.data;
    }
  } catch (err) {
    console.warn('[AdminSections] Backend fetch error, loading cache:', err);
  }

  try {
    const raw = await AsyncStorage.getItem(SECTIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}

  return [];
}

/**
 * Fetch Custom Categories from real backend API
 */
export async function getAdminCustomCategories(): Promise<AdminCustomCategory[]> {
  try {
    const res = await apiClient.get('/categories');
    if (res?.success && Array.isArray(res.data)) {
      await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(res.data));
      return res.data;
    }
  } catch (err) {
    console.warn('[AdminCategories] Backend fetch error, loading cache:', err);
  }

  try {
    const raw = await AsyncStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}

  return [];
}

/**
 * Fetch single Item by ID with full detail specs
 */
export async function getAdminSectionItemById(itemId: string): Promise<AdminSectionItem | null> {
  try {
    const res = await apiClient.get(`/sections/items/${itemId}`);
    if (res?.success && res.data) {
      return res.data;
    }
  } catch (err) {
    console.warn('[AdminSections] Backend item fetch fallback to cache:', err);
  }

  const sections = await getAdminCustomSections();
  for (const s of sections) {
    const found = s.items?.find((i) => i.id === itemId);
    if (found) {
      return {
        ...found,
        section: { id: s.id, title: s.title, subtitle: s.subtitle },
      };
    }
  }

  const categories = await getAdminCustomCategories();
  for (const c of categories) {
    const found = c.items?.find((i) => i.id === itemId);
    if (found) {
      return {
        ...found,
        category: { id: c.id, name: c.name, image: c.image },
      };
    }
  }

  // Fallback 3: Check /listings/:id
  try {
    const listingRes: any = await apiClient.get(`/listings/${itemId}`);
    if (listingRes?.success && (listingRes.data || listingRes.venue)) {
      const itemData = listingRes.data || listingRes.venue;
      return {
        id: itemData.id,
        title: itemData.title || itemData.name,
        subtitle: itemData.partner?.businessName || itemData.subCategory || itemData.category,
        badge: itemData.category || '',
        cornerTag: itemData.category || '',
        location: itemData.location || itemData.city || '',
        itemType: 'BOOKING',
        price: typeof itemData.price === 'number' ? itemData.price : (typeof itemData.pricing === 'number' ? itemData.pricing : 0),
        priceUnit: itemData.pricingUnit || 'per booking',
        image: Array.isArray(itemData.images) && itemData.images[0] ? itemData.images[0] : (itemData.imageUrl || ''),
        images: itemData.images,
        features: Array.isArray(itemData.features) ? itemData.features : [],
        description: itemData.description,
        rating: itemData.rating || 0,
        reviews: itemData.reviews || itemData.totalBookings || 0,
        capacity: itemData.capacity || itemData.maxGuests,
        minGuests: itemData.minGuests,
        maxGuests: itemData.maxGuests || itemData.capacity,
        baseHallPrice: itemData.baseHallPrice,
        pricePerPlateVeg: itemData.pricePerPlateVeg || itemData.pricePerPlate,
        pricePerPlateNonVeg: itemData.pricePerPlateNonVeg,
        pricePerGuest: itemData.pricePerGuest,
        supportedCelebrations: itemData.supportedCelebrations,
        celebrationPricing: itemData.celebrationPricing,
        amenitiesPolicy: itemData.amenitiesPolicy,
        addOnServices: itemData.addOnServices,
        customServices: itemData.customServices,
        packages: itemData.packages,
        mapUrl: itemData.mapUrl,
        latitude: itemData.latitude,
        longitude: itemData.longitude,
      };
    }
  } catch (err) {}

  return null;
}

/**
 * Book an item with Date, Time, User details
 */
export async function bookSectionItem(
  itemId: string,
  payload: {
    bookingDate: string;
    bookingTime?: string;
    quantity?: number;
    guestCount?: number;
    bookingOption?: 'PER_PLATE' | 'FULL_VENUE';
    platesCount?: number;
    vegPlatesCount?: number;
    nonVegPlatesCount?: number;
    pricePerPlateVeg?: number;
    pricePerPlateNonVeg?: number;
    bookingDays?: number;
    customSubtotal?: number;
    customGrossTotal?: number;
    paymentMode?: 'TOKEN' | 'FULL';
    walletPreDeducted?: boolean;
    pricePerPlate?: number;
    userName: string;
    userPhone: string;
    userEmail?: string;
    notes?: string;
    walletDiscount?: number;
    celebrationType?: string;
    selectedAddOns?: any[];
    selectedPackage?: { name: string; price: number; guests?: number };
  }
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const res = await apiClient.post(`/sections/items/${itemId}/book`, payload);
    if (res?.success) {
      // If server confirmed immediately (e.g. free pass), save locally in RoomDatabase
      if (res.data?.status === 'CONFIRMED') {
        try {
          await RoomDatabase.saveBooking({
            id: res.data?.id || `bkg_${Date.now()}`,
            title: res.data?.item?.title || 'Celebration Booking',
            category: res.data?.item?.itemType || 'Custom Section',
            date: payload.bookingDate,
            amount: res.data?.totalAmount || 0,
            status: 'CONFIRMED',
            ticketsCount: payload.quantity || 1,
            guestCount: payload.guestCount,
            platesCount: payload.platesCount,
            vegPlatesCount: payload.vegPlatesCount,
            nonVegPlatesCount: payload.nonVegPlatesCount,
            bookingDays: payload.bookingDays,
            createdAt: new Date().toISOString(),
            qrCode: res.data?.ticketCode || 'HL-TCK-PASS',
            serverVerified: true,
          });
        } catch (err) {
          console.warn('Failed to cache booking locally:', err);
        }
      }
      return { success: true, data: res.data };
    }
    return { success: false, error: res?.error || 'Booking failed' };
  } catch (err: any) {
    return { success: false, error: err.message || 'Network request failed' };
  }
}

export const PRESET_CELEBRATION_IMAGES: Array<{ label: string; title: string; url: string }> = [];

const HERO_SLIDES_STORAGE_KEY = '@happylokam_admin_hero_slides_v4';

/**
 * Fetch Hero Slides from real backend or local cache
 */
export async function getAdminHeroSlides(): Promise<any[]> {
  try {
    const res = await apiClient.get('/hero-slides');
    const slides = res?.data || res?.slides || [];
    if (Array.isArray(slides) && slides.length > 0) {
      await AsyncStorage.setItem(HERO_SLIDES_STORAGE_KEY, JSON.stringify(slides));
      return slides;
    }
  } catch (err) {
    console.warn('[AdminHeroSlides] Backend fetch error, loading cache:', err);
  }

  try {
    const raw = await AsyncStorage.getItem(HERO_SLIDES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}

  return [];
}

/**
 * Save new or updated Hero Slide (calls POST /hero-slides)
 */
export async function saveAdminHeroSlide(slide: {
  id?: string;
  image: string;
  badge?: string;
  title1: string;
  title2?: string;
  desc?: string;
  ctaText?: string;
  ctaLink?: string;
  gradient?: string;
}): Promise<any[]> {
  try {
    await apiClient.post('/hero-slides', {
      ...slide,
      title1: slide.title1,
      title2: slide.title2 || '',
      desc: slide.desc || '',
      badge: slide.badge || 'happylokam Special',
      image: slide.image,
      ctaText: slide.ctaText || 'Search Packages',
      ctaLink: slide.ctaLink || '/search',
      gradient: slide.gradient || 'from-rose-500 to-rose-700',
    });
  } catch (err) {
    console.warn('saveAdminHeroSlide backend error:', err);
  }

  const current = await getAdminHeroSlides();
  const newSlide = {
    id: slide.id || `slide_${Date.now()}`,
    title: `${slide.title1} ${slide.title2 || ''}`.trim(),
    subtitle: slide.desc || '',
    badge: slide.badge || 'happylokam Special',
    image: slide.image,
    gradient: slide.gradient || 'from-rose-500 to-rose-700',
    ctaText: slide.ctaText || 'Search Packages',
    ctaLink: slide.ctaLink || '/search',
  };

  const updated = [newSlide, ...current.filter((s: any) => s.id !== newSlide.id)];
  await AsyncStorage.setItem(HERO_SLIDES_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

/**
 * Delete Hero Slide by ID (calls DELETE /hero-slides/:id)
 */
export async function deleteAdminHeroSlide(slideId: string): Promise<any[]> {
  try {
    await apiClient.delete(`/hero-slides/${slideId}`);
  } catch (err) {
    console.warn('deleteAdminHeroSlide backend error:', err);
  }

  const current = await getAdminHeroSlides();
  const updated = current.filter((s: any) => s.id !== slideId);
  await AsyncStorage.setItem(HERO_SLIDES_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}


export async function saveAdminCustomSection(section: AdminCustomSection): Promise<AdminCustomSection[]> {
  try {
    await apiClient.post('/sections', section);
  } catch (err) {
    console.warn('saveAdminCustomSection backend error:', err);
  }
  const current = await getAdminCustomSections();
  const existingIdx = current.findIndex((s) => s.id === section.id);
  let updated: AdminCustomSection[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = section;
  } else {
    updated = [section, ...current];
  }
  await AsyncStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function deleteAdminCustomSection(sectionId: string): Promise<AdminCustomSection[]> {
  try {
    await apiClient.delete(`/sections/${sectionId}`);
  } catch (err) {
    console.warn('deleteAdminCustomSection backend error:', err);
  }
  const current = await getAdminCustomSections();
  const updated = current.filter((s) => s.id !== sectionId);
  await AsyncStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function deleteAdminSectionItem(sectionId: string, itemId: string): Promise<AdminCustomSection[]> {
  try {
    await apiClient.delete(`/sections/items/${itemId}`);
  } catch (err) {
    console.warn('deleteAdminSectionItem backend error:', err);
  }
  const current = await getAdminCustomSections();
  const updated = current.map((s) => {
    if (s.id === sectionId) {
      return { ...s, items: (s.items || []).filter((i) => i.id !== itemId) };
    }
    return s;
  });
  await AsyncStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function saveAdminCustomCategory(category: AdminCustomCategory): Promise<AdminCustomCategory[]> {
  try {
    await apiClient.post('/categories', {
      name: category.name,
      image: category.image,
      tag: category.tag,
      order: category.order || 0,
    });
  } catch (err) {
    console.warn('saveAdminCustomCategory backend error:', err);
  }
  const current = await getAdminCustomCategories();
  const existingIdx = current.findIndex((c) => c.id === category.id);
  let updated: AdminCustomCategory[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = category;
  } else {
    updated = [category, ...current];
  }
  await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function deleteAdminCustomCategory(categoryId: string): Promise<AdminCustomCategory[]> {
  try {
    await apiClient.delete(`/categories/${categoryId}`);
  } catch (err) {
    console.warn('deleteAdminCustomCategory backend error:', err);
  }
  const current = await getAdminCustomCategories();
  const updated = current.filter((c) => c.id !== categoryId);
  await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function clearAdminCustomCategories(): Promise<AdminCustomCategory[]> {
  try {
    await apiClient.delete('/categories/clear/all');
  } catch (err) {
    console.warn('clearAdminCustomCategories backend error:', err);
  }
  await AsyncStorage.removeItem(CATEGORIES_STORAGE_KEY);
  return [];
}

export async function saveAdminSubCategory(
  categoryId: string,
  subCategory: AdminSubCategory
): Promise<AdminCustomCategory[]> {
  try {
    await apiClient.post(`/categories/${categoryId}/subcategories`, subCategory);
  } catch (err) {
    console.warn('saveAdminSubCategory backend error:', err);
  }
  const current = await getAdminCustomCategories();
  const updated = current.map((c) => {
    if (c.id === categoryId) {
      const existingSubs = c.subCategories || [];
      const subIdx = existingSubs.findIndex((s) => s.id === subCategory.id);
      let newSubs: AdminSubCategory[];
      if (subIdx >= 0) {
        newSubs = [...existingSubs];
        newSubs[subIdx] = subCategory;
      } else {
        newSubs = [...existingSubs, subCategory];
      }
      return { ...c, subCategories: newSubs };
    }
    return c;
  });
  await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function deleteAdminSubCategory(
  categoryId: string,
  subCategoryId: string
): Promise<AdminCustomCategory[]> {
  try {
    await apiClient.delete(`/categories/${categoryId}/subcategories/${subCategoryId}`);
  } catch (err) {
    console.warn('deleteAdminSubCategory backend error:', err);
  }
  const current = await getAdminCustomCategories();
  const updated = current.map((c) => {
    if (c.id === categoryId) {
      const existingSubs = c.subCategories || [];
      return { ...c, subCategories: existingSubs.filter((s) => s.id !== subCategoryId) };
    }
    return c;
  });
  await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function saveAdminSectionItem(
  item: AdminSectionItem,
  target: { sectionId?: string; categoryId?: string }
): Promise<{ sections: AdminCustomSection[]; categories: AdminCustomCategory[] }> {
  try {
    await apiClient.post('/sections/items', {
      ...item,
      sectionId: target.sectionId,
      categoryId: target.categoryId,
    });
  } catch (err) {
    console.warn('saveAdminSectionItem backend error:', err);
  }

  let updatedSections = await getAdminCustomSections();
  let updatedCategories = await getAdminCustomCategories();

  if (target.sectionId) {
    updatedSections = updatedSections.map((s) => {
      if (s.id === target.sectionId) {
        const items = s.items ? [...s.items.filter((i) => i.id !== item.id), item] : [item];
        return { ...s, items };
      }
      return s;
    });
    await AsyncStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(updatedSections));
  }

  if (target.categoryId) {
    updatedCategories = updatedCategories.map((c) => {
      if (c.id === target.categoryId) {
        const items = c.items ? [...c.items.filter((i) => i.id !== item.id), item] : [item];
        return { ...c, items };
      }
      return c;
    });
    await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updatedCategories));
  }

  return { sections: updatedSections, categories: updatedCategories };
}



// ==========================================
// ADVANCE FILTERS & THEMES MODEL & API
// ==========================================
export interface AdvanceFilterModel {
  id: string;
  title: string;
  subtitle?: string;
  tag?: string;
  route?: string;
  category?: string;
  keywords?: string[];
  icon?: string;
  filterType?: string;
  order?: number;
  isActive?: boolean;
}

const FILTERS_STORAGE_KEY = '@happylokam_advance_filters_v1';

export async function getAdvanceFilters(): Promise<AdvanceFilterModel[]> {
  try {
    const res = await apiClient.get('/sections/filters');
    if (res?.success && Array.isArray(res.data)) {
      await AsyncStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(res.data));
      return res.data;
    }
  } catch (err) {
    console.warn('[AdvanceFilters] Backend fetch error, loading cache:', err);
  }

  try {
    const raw = await AsyncStorage.getItem(FILTERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}

  return [];
}
