import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Star,
  MapPin,
  Users,
  Sparkles,
  Check,
  RotateCcw,
  SlidersHorizontal,
  IndianRupee,
  Tag,
  Layers,
  Grid2x2,
  ArrowUpDown,
  ShieldCheck,
  Navigation,
  Search,
} from 'lucide-react-native';
import {
  OCCASION_HIERARCHIES,
  DEFAULT_ALL_SUBCATEGORIES,
  PRIMARY_CELEBRATION_TABS,
} from '../constants/celebrationHierarchy';

export interface FilterState {
  category: string;
  subCategory?: string;
  sortBy: 'featured' | 'price_low' | 'price_high' | 'rating' | 'distance_near';
  priceRange: string;
  minPrice?: number;
  maxPrice?: number;
  minRating: number;
  city: string;
  capacity: string;
  amenities: string[];
  tags?: string[];
  celebrationType?: string;
  perPersonBudget?: string;
  verifiedOnly?: boolean;
  tokenAvailableOnly?: boolean;
}

export const DEFAULT_FILTERS: FilterState = {
  category: 'All',
  subCategory: 'all',
  sortBy: 'featured',
  priceRange: 'all',
  minPrice: undefined,
  maxPrice: undefined,
  minRating: 0,
  city: 'All',
  capacity: 'all',
  amenities: [],
  tags: [],
  celebrationType: 'all',
  perPersonBudget: 'all',
  verifiedOnly: false,
  tokenAvailableOnly: false,
};

interface AdvancedFilterModalProps {
  visible: boolean;
  filters: FilterState;
  totalMatches: number;
  onClose: () => void;
  onApply: (filters: FilterState) => void;
  onReset: () => void;
}

type FilterTabId =
  | 'occasion'
  | 'category'
  | 'subcategory'
  | 'price'
  | 'location'
  | 'rating'
  | 'capacity'
  | 'amenities'
  | 'tags'
  | 'sort';

const CATEGORY_FILTER_OPTIONS = [
  { id: 'All', label: '✨ All Service Categories' },
  { id: 'VENUE', label: '🏛️ Venues, Banquets & Lawns' },
  { id: 'RESTAURANT', label: '🍽️ Restaurants, Cafes & Restros' },
  { id: 'CATERING', label: '🍛 Catering & Royal Buffets' },
  { id: 'PHOTOGRAPHY', label: '📸 Photography & 4K Cinema' },
  { id: 'DJ_MUSIC', label: '🎵 DJ, Live Sound & FX' },
  { id: 'DECORATION', label: '🌸 Stage Themes & Decor' },
  { id: 'MAKEUP', label: '💄 Bridal Makeup & Styling' },
  { id: 'MEHNDI', label: '🌿 Mehndi & Henna Artists' },
  { id: 'PRIEST_PANDIT', label: '🪔 Vedic Pandits & Puja' },
  { id: 'CHOREOGRAPHY', label: '💃 Sangeet Choreography' },
  { id: 'ENTERTAINER', label: '🪄 Magicians, Emcees & Artists' },
  { id: 'Packages', label: '🎁 Complete Event Packages' },
];

const SORT_OPTIONS: { id: FilterState['sortBy']; label: string; desc: string }[] = [
  { id: 'featured', label: '🔥 Featured & Trending', desc: 'Top curated celebration picks first' },
  { id: 'distance_near', label: '📍 Nearest First (GPS)', desc: 'Closest verified venues & services' },
  { id: 'rating', label: '⭐ Highest Rated First', desc: 'Best customer review scores' },
  { id: 'price_low', label: '💰 Price: Low to High', desc: 'Most affordable options first' },
  { id: 'price_high', label: '👑 Price: High to Low', desc: 'Luxury & royal collections first' },
];

const BUDGET_OPTIONS = [
  { id: 'all', label: 'Any Budget' },
  { id: 'under_50k', label: 'Under ₹50,000' },
  { id: '50k_150k', label: '₹50,000 – ₹1.5L' },
  { id: '150k_300k', label: '₹1.5L – ₹3.0L' },
  { id: 'above_300k', label: '₹3.0L & Above' },
];

const PER_PERSON_OPTIONS = [
  { id: 'all', label: 'Any Per-Plate Rate' },
  { id: 'under_500', label: '₹500 & Below / plate' },
  { id: '500_1000', label: '₹500 – ₹1,000 / plate' },
  { id: '1000_2000', label: '₹1,000 – ₹2,000 / plate' },
  { id: 'above_2000', label: '₹2,000+ Luxury Buffet' },
];

const RATING_OPTIONS = [
  { label: 'All Ratings', value: 0 },
  { label: '3.5+ ★ Good', value: 3.5 },
  { label: '4.0+ ★ Very Good', value: 4.0 },
  { label: '4.5+ ★ Top Rated', value: 4.5 },
  { label: '4.8+ ★ Elite Host', value: 4.8 },
];

const CAPACITY_OPTIONS = [
  { id: 'all', label: 'Any Guest Count' },
  { id: 'small', label: 'Intimate (Up to 100 Guests)' },
  { id: 'medium', label: 'Medium (100 – 300 Guests)' },
  { id: 'large', label: 'Grand (300 – 800 Guests)' },
  { id: 'mega', label: 'Mega Royal (800+ Guests)' },
];

const POPULAR_CITIES = [
  'All',
  'Patna',
  'Gaya',
  'Muzaffarpur',
  'Bhagalpur',
  'Darbhanga',
  'Delhi NCR',
  'Varanasi',
  'Lucknow',
  'Kolkata',
  'Mumbai',
  'Jaipur',
];

const AMENITIES_LIST = [
  'Pure Veg Kitchen',
  'Veg & Non-Veg Available',
  'Jain Food Available',
  'Central Air Conditioned',
  'Valet Parking',
  'Bridal Changing Suite',
  'Open Lawn & Garden',
  '24x7 DG Power Backup',
  '4K Drone Aerial Shoot',
  'Cinematic Teaser Film',
  'Cold Pyro & Sparklers',
  'LED Dance Floor',
  'Fresh Exotic Flowers',
  'Doorstep Service Available',
  'Hawan Samagri Kit',
];

const DISCOVERY_TAGS_LIST = [
  '20% Token Lock',
  'Verified Partner',
  'Open Lawn',
  'Central AC Hall',
  'Rooftop Dining',
  'Poolside',
  'Live Chaat Counters',
  'Live Tandoor',
  'Pre-Wedding Shoot',
  'Candid Photography',
  'Punjabi Dhol',
  'JBL Dual Bass',
  'Floral Mandap',
  'Balloon Arch',
  'Airbrush Bridal',
  'Custom Cakes',
  'Private Cabin',
  'Budget Friendly',
  'Luxury Premium',
  'Instant Booking',
];

export default function AdvancedFilterModal({
  visible,
  filters: initialFilters,
  totalMatches,
  onClose,
  onApply,
  onReset,
}: AdvancedFilterModalProps) {
  const insets = useSafeAreaInsets();
  const [localFilters, setLocalFilters] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
    tags: initialFilters.tags || [],
    amenities: initialFilters.amenities || [],
  });
  const [activeTab, setActiveTab] = useState<FilterTabId>('occasion');
  const [amenitySearch, setAmenitySearch] = useState('');
  const [tagSearch, setTagSearch] = useState('');

  React.useEffect(() => {
    setLocalFilters({
      ...DEFAULT_FILTERS,
      ...initialFilters,
      tags: initialFilters.tags || [],
      amenities: initialFilters.amenities || [],
    });
  }, [initialFilters, visible]);

  const dynamicSubCategories = useMemo(() => {
    const celebKey = (localFilters.celebrationType || 'all').toUpperCase();
    if (celebKey !== 'ALL' && OCCASION_HIERARCHIES[celebKey]) {
      return OCCASION_HIERARCHIES[celebKey].subCategories.filter((s) => s.categoryKey !== 'ALL');
    }
    const catKey = (localFilters.category || 'All').toUpperCase();
    if (catKey !== 'ALL') {
      const matched: typeof DEFAULT_ALL_SUBCATEGORIES = [];
      Object.values(OCCASION_HIERARCHIES).forEach((h) => {
        h.subCategories.forEach((sc) => {
          if (sc.categoryKey.toUpperCase() === catKey && !matched.some((m) => m.label === sc.label)) {
            matched.push(sc);
          }
        });
      });
      if (matched.length > 0) return matched;
    }
    return DEFAULT_ALL_SUBCATEGORIES.filter((s) => s.categoryKey !== 'ALL');
  }, [localFilters.celebrationType, localFilters.category]);

  const toggleAmenity = (am: string) => {
    const current = localFilters.amenities || [];
    const exists = current.includes(am);
    setLocalFilters({
      ...localFilters,
      amenities: exists ? current.filter((item) => item !== am) : [...current, am],
    });
  };

  const toggleTag = (tagVal: string) => {
    const current = localFilters.tags || [];
    const exists = current.some((t) => t.toLowerCase() === tagVal.toLowerCase());
    setLocalFilters({
      ...localFilters,
      tags: exists
        ? current.filter((t) => t.toLowerCase() !== tagVal.toLowerCase())
        : [...current, tagVal],
    });
  };

  const handleReset = () => {
    setLocalFilters(DEFAULT_FILTERS);
    setAmenitySearch('');
    setTagSearch('');
    onReset();
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const countForTab = (tab: FilterTabId): number => {
    switch (tab) {
      case 'occasion':
        return localFilters.celebrationType && localFilters.celebrationType !== 'all' ? 1 : 0;
      case 'category':
        return localFilters.category !== 'All' ? 1 : 0;
      case 'subcategory':
        return localFilters.subCategory && localFilters.subCategory !== 'all' ? 1 : 0;
      case 'price':
        return (
          (localFilters.priceRange !== 'all' ? 1 : 0) +
          (localFilters.minPrice !== undefined ? 1 : 0) +
          (localFilters.maxPrice !== undefined ? 1 : 0) +
          (localFilters.perPersonBudget && localFilters.perPersonBudget !== 'all' ? 1 : 0)
        );
      case 'location':
        return localFilters.city !== 'All' ? 1 : 0;
      case 'rating':
        return (
          (localFilters.minRating > 0 ? 1 : 0) +
          (localFilters.verifiedOnly ? 1 : 0) +
          (localFilters.tokenAvailableOnly ? 1 : 0)
        );
      case 'capacity':
        return localFilters.capacity !== 'all' ? 1 : 0;
      case 'amenities':
        return (localFilters.amenities || []).length;
      case 'tags':
        return (localFilters.tags || []).length;
      case 'sort':
        return localFilters.sortBy !== 'featured' ? 1 : 0;
    }
  };

  const totalActiveFilters =
    countForTab('occasion') +
    countForTab('category') +
    countForTab('subcategory') +
    countForTab('price') +
    countForTab('location') +
    countForTab('rating') +
    countForTab('capacity') +
    countForTab('amenities') +
    countForTab('tags') +
    countForTab('sort');

  const LEFT_TABS: { id: FilterTabId; label: string; Icon: any }[] = [
    { id: 'occasion', label: 'Occasions', Icon: Sparkles },
    { id: 'category', label: 'Categories', Icon: Layers },
    { id: 'subcategory', label: 'Sub-Types', Icon: Grid2x2 },
    { id: 'price', label: 'Price & Plate', Icon: IndianRupee },
    { id: 'location', label: 'Location', Icon: MapPin },
    { id: 'rating', label: 'Rating & Trust', Icon: Star },
    { id: 'capacity', label: 'Guest Count', Icon: Users },
    { id: 'amenities', label: 'Amenities', Icon: ShieldCheck },
    { id: 'tags', label: 'Tags', Icon: Tag },
    { id: 'sort', label: 'Sort By', Icon: ArrowUpDown },
  ];

  const filteredAmenities = AMENITIES_LIST.filter((a) =>
    a.toLowerCase().includes(amenitySearch.trim().toLowerCase())
  );
  const filteredTags = DISCOVERY_TAGS_LIST.filter((t) =>
    t.toLowerCase().includes(tagSearch.trim().toLowerCase())
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: Math.max(insets.top, 12) }]}>
        {/* Header Bar */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View style={styles.filterIconBox}>
              <SlidersHorizontal size={18} color="#e11d48" />
            </View>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.headerTitle}>Filters &amp; Refine</Text>
                {totalActiveFilters > 0 && (
                  <View style={styles.headerCountBadge}>
                    <Text style={styles.headerCountText}>{totalActiveFilters} Active</Text>
                  </View>
                )}
              </View>
              <Text style={styles.headerSubtitle}>
                Choose a filter section on the left &amp; tailor your celebration
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handleReset} style={styles.resetBtn}>
              <RotateCcw size={13} color="#64748b" />
              <Text style={styles.resetBtnText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={19} color="#0f172a" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Split Pane Body: Left Vertical Tabs + Right Dynamic Options Pane */}
        <View style={styles.splitBody}>
          {/* Left Vertical Filter Tab Rail */}
          <ScrollView style={styles.leftRail} showsVerticalScrollIndicator={false}>
            {LEFT_TABS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              const badgeCount = countForTab(id);
              return (
                <TouchableOpacity
                  key={id}
                  onPress={() => setActiveTab(id)}
                  style={[styles.leftTab, isActive && styles.leftTabActive]}
                  activeOpacity={0.8}
                >
                  {isActive && <View style={styles.leftActiveBar} />}
                  <Icon size={15} color={isActive ? '#e11d48' : '#64748b'} />
                  <Text style={[styles.leftTabText, isActive && styles.leftTabTextActive]} numberOfLines={2}>
                    {label}
                  </Text>
                  {badgeCount > 0 && (
                    <View style={styles.leftTabCount}>
                      <Text style={styles.leftTabCountText}>{badgeCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
            <View style={{ height: 32 }} />
          </ScrollView>

          {/* Right Scrollable Options Pane */}
          <ScrollView
            style={styles.rightPane}
            contentContainerStyle={styles.rightPaneContent}
            showsVerticalScrollIndicator={false}
          >
            {/* TAB 1: OCCASIONS */}
            {activeTab === 'occasion' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Select Occasion / Celebration</Text>
                <Text style={styles.paneHint}>Narrow down venues &amp; artists suited for your event type.</Text>
                <View style={styles.optionsList}>
                  {PRIMARY_CELEBRATION_TABS.map((t) => {
                    const normalizedId = t.id === 'ALL' ? 'all' : t.id;
                    const isSelected = (localFilters.celebrationType || 'all').toLowerCase() === normalizedId.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={t.id}
                        style={[styles.selectRowCard, isSelected && styles.selectRowCardActive]}
                        onPress={() =>
                          setLocalFilters({
                            ...localFilters,
                            celebrationType: normalizedId,
                            subCategory: 'all',
                          })
                        }
                        activeOpacity={0.8}
                      >
                        <Text style={styles.rowEmoji}>{t.icon}</Text>
                        <Text style={[styles.selectRowText, isSelected && styles.selectRowTextActive]}>
                          {t.label}
                        </Text>
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 2: SERVICE CATEGORIES */}
            {activeTab === 'category' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Service Category</Text>
                <Text style={styles.paneHint}>Filter strictly by provider type (Venues, Caterers, DJ, Photo, etc.)</Text>
                <View style={styles.optionsList}>
                  {CATEGORY_FILTER_OPTIONS.map((c) => {
                    const isSelected = localFilters.category === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[styles.selectRowCard, isSelected && styles.selectRowCardActive]}
                        onPress={() => setLocalFilters({ ...localFilters, category: c.id, subCategory: 'all' })}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.selectRowText, isSelected && styles.selectRowTextActive]}>
                          {c.label}
                        </Text>
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 3: SUB-CATEGORIES */}
            {activeTab === 'subcategory' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Specializations &amp; Sub-Types</Text>
                <Text style={styles.paneHint}>
                  Sub-categories based on your selected occasion &amp; category.
                </Text>
                <View style={styles.optionsList}>
                  <TouchableOpacity
                    style={[
                      styles.selectRowCard,
                      (!localFilters.subCategory || localFilters.subCategory === 'all') && styles.selectRowCardActive,
                    ]}
                    onPress={() => setLocalFilters({ ...localFilters, subCategory: 'all' })}
                  >
                    <Text style={styles.rowEmoji}>✨</Text>
                    <Text
                      style={[
                        styles.selectRowText,
                        (!localFilters.subCategory || localFilters.subCategory === 'all') && styles.selectRowTextActive,
                      ]}
                    >
                      All Sub-Categories
                    </Text>
                    <View
                      style={[
                        styles.radioCircle,
                        (!localFilters.subCategory || localFilters.subCategory === 'all') && styles.radioCircleActive,
                      ]}
                    >
                      {(!localFilters.subCategory || localFilters.subCategory === 'all') && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                  </TouchableOpacity>

                  {dynamicSubCategories.map((sub) => {
                    const isSelected =
                      (localFilters.subCategory || '').toLowerCase() === sub.label.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={sub.id}
                        style={[styles.selectRowCard, isSelected && styles.selectRowCardActive]}
                        onPress={() => setLocalFilters({ ...localFilters, subCategory: sub.label })}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.rowEmoji}>{sub.icon}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.selectRowText, isSelected && styles.selectRowTextActive]}>
                            {sub.label}
                          </Text>
                          {sub.tagline && <Text style={styles.subTagline}>{sub.tagline}</Text>}
                        </View>
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 4: PRICE & PER-PLATE BUDGET */}
            {activeTab === 'price' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Package Budget Range</Text>
                <Text style={styles.paneHint}>Select a preset budget or type exact Min / Max in ₹.</Text>

                <View style={styles.pillsWrap}>
                  {BUDGET_OPTIONS.map((b) => {
                    const isSelected = localFilters.priceRange === b.id;
                    return (
                      <TouchableOpacity
                        key={b.id}
                        style={[styles.pillOption, isSelected && styles.pillOptionActive]}
                        onPress={() =>
                          setLocalFilters({
                            ...localFilters,
                            priceRange: b.id,
                            minPrice: undefined,
                            maxPrice: undefined,
                          })
                        }
                      >
                        <Text style={[styles.pillOptionText, isSelected && styles.pillOptionTextActive]}>
                          {b.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.subGroupHeading}>CUSTOM MIN / MAX PRICE (₹)</Text>
                <View style={styles.customRangeRow}>
                  <View style={styles.priceBox}>
                    <Text style={styles.priceBoxLabel}>Min (₹)</Text>
                    <TextInput
                      style={styles.priceBoxInput}
                      placeholder="e.g. 5000"
                      placeholderTextColor="#94a3b8"
                      keyboardType="numeric"
                      value={localFilters.minPrice !== undefined ? String(localFilters.minPrice) : ''}
                      onChangeText={(txt) => {
                        const n = parseInt(txt.replace(/\D/g, ''), 10);
                        setLocalFilters({
                          ...localFilters,
                          priceRange: 'all',
                          minPrice: Number.isFinite(n) ? n : undefined,
                        });
                      }}
                    />
                  </View>
                  <Text style={{ fontWeight: '800', color: '#64748b' }}>to</Text>
                  <View style={styles.priceBox}>
                    <Text style={styles.priceBoxLabel}>Max (₹)</Text>
                    <TextInput
                      style={styles.priceBoxInput}
                      placeholder="e.g. 150000"
                      placeholderTextColor="#94a3b8"
                      keyboardType="numeric"
                      value={localFilters.maxPrice !== undefined ? String(localFilters.maxPrice) : ''}
                      onChangeText={(txt) => {
                        const n = parseInt(txt.replace(/\D/g, ''), 10);
                        setLocalFilters({
                          ...localFilters,
                          priceRange: 'all',
                          maxPrice: Number.isFinite(n) ? n : undefined,
                        });
                      }}
                    />
                  </View>
                </View>

                <Text style={[styles.subGroupHeading, { marginTop: 18 }]}>PER-PLATE CATERING RATE</Text>
                <View style={styles.pillsWrap}>
                  {PER_PERSON_OPTIONS.map((p) => {
                    const isSelected = (localFilters.perPersonBudget || 'all') === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[styles.pillOption, isSelected && styles.pillOptionActive]}
                        onPress={() => setLocalFilters({ ...localFilters, perPersonBudget: p.id })}
                      >
                        <Text style={[styles.pillOptionText, isSelected && styles.pillOptionTextActive]}>
                          {p.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 5: LOCATION & GPS */}
            {activeTab === 'location' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>City, Area &amp; Proximity</Text>
                <Text style={styles.paneHint}>Search any city or pick a popular destination below.</Text>

                <View style={styles.searchInputRow}>
                  <Search size={15} color="#64748b" />
                  <TextInput
                    style={styles.searchField}
                    placeholder="Type city, area, landmark (e.g. Boring Road)..."
                    placeholderTextColor="#94a3b8"
                    value={localFilters.city === 'All' ? '' : localFilters.city}
                    onChangeText={(text) =>
                      setLocalFilters({ ...localFilters, city: text.trim() ? text : 'All' })
                    }
                  />
                  {localFilters.city !== 'All' && (
                    <TouchableOpacity onPress={() => setLocalFilters({ ...localFilters, city: 'All' })}>
                      <X size={15} color="#64748b" />
                    </TouchableOpacity>
                  )}
                </View>

                <TouchableOpacity
                  style={[
                    styles.gpsToggleCard,
                    localFilters.sortBy === 'distance_near' && styles.gpsToggleCardActive,
                  ]}
                  onPress={() =>
                    setLocalFilters({
                      ...localFilters,
                      sortBy: localFilters.sortBy === 'distance_near' ? 'featured' : 'distance_near',
                    })
                  }
                  activeOpacity={0.85}
                >
                  <Navigation
                    size={16}
                    color={localFilters.sortBy === 'distance_near' ? '#ffffff' : '#e11d48'}
                  />
                  <Text
                    style={[
                      styles.gpsToggleText,
                      localFilters.sortBy === 'distance_near' && { color: '#ffffff' },
                    ]}
                  >
                    Sort Nearest Using My GPS Location
                  </Text>
                </TouchableOpacity>

                <Text style={styles.subGroupHeading}>POPULAR CITIES</Text>
                <View style={styles.pillsWrap}>
                  {POPULAR_CITIES.map((c) => {
                    const isSelected = localFilters.city.toLowerCase() === c.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={c}
                        style={[styles.pillOption, isSelected && styles.pillOptionActive]}
                        onPress={() => setLocalFilters({ ...localFilters, city: c })}
                      >
                        <Text style={[styles.pillOptionText, isSelected && styles.pillOptionTextActive]}>
                          {c === 'All' ? '🌍 All Locations' : c}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 6: RATING & TRUST */}
            {activeTab === 'rating' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Customer Rating &amp; Trust</Text>
                <Text style={styles.paneHint}>Filter top-rated, verified hosts with token lock support.</Text>

                <View style={styles.optionsList}>
                  {RATING_OPTIONS.map((r) => {
                    const isSelected = localFilters.minRating === r.value;
                    return (
                      <TouchableOpacity
                        key={r.value}
                        style={[styles.selectRowCard, isSelected && styles.selectRowCardActive]}
                        onPress={() => setLocalFilters({ ...localFilters, minRating: r.value })}
                      >
                        <Star
                          size={15}
                          color={isSelected ? '#e11d48' : '#f59e0b'}
                          fill={r.value > 0 ? (isSelected ? '#e11d48' : '#f59e0b') : 'none'}
                        />
                        <Text style={[styles.selectRowText, isSelected && styles.selectRowTextActive]}>
                          {r.label}
                        </Text>
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.subGroupHeading, { marginTop: 18 }]}>BOOKING ASSURANCE</Text>
                <TouchableOpacity
                  style={[styles.amenityRow, localFilters.verifiedOnly && styles.amenityRowActive]}
                  onPress={() =>
                    setLocalFilters({ ...localFilters, verifiedOnly: !localFilters.verifiedOnly })
                  }
                >
                  <View style={[styles.checkbox, localFilters.verifiedOnly && styles.checkboxActive]}>
                    {localFilters.verifiedOnly && <Check size={12} color="#ffffff" strokeWidth={3} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.amenityText, localFilters.verifiedOnly && styles.amenityTextActive]}>
                      🛡️ HappyLokam KYC Verified Partners Only
                    </Text>
                    <Text style={styles.subTagline}>Background checked venues &amp; vendors</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.amenityRow, { marginTop: 8 }, localFilters.tokenAvailableOnly && styles.amenityRowActive]}
                  onPress={() =>
                    setLocalFilters({
                      ...localFilters,
                      tokenAvailableOnly: !localFilters.tokenAvailableOnly,
                    })
                  }
                >
                  <View style={[styles.checkbox, localFilters.tokenAvailableOnly && styles.checkboxActive]}>
                    {localFilters.tokenAvailableOnly && <Check size={12} color="#ffffff" strokeWidth={3} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.amenityText,
                        localFilters.tokenAvailableOnly && styles.amenityTextActive,
                      ]}
                    >
                      🔒 20% Token Date-Lock Eligible
                    </Text>
                    <Text style={styles.subTagline}>Lock celebration dates with just 20% advance</Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {/* TAB 7: GUEST CAPACITY */}
            {activeTab === 'capacity' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Guest Gathering Size</Text>
                <Text style={styles.paneHint}>Choose capacity range suited for your guest count.</Text>

                <View style={styles.optionsList}>
                  {CAPACITY_OPTIONS.map((cap) => {
                    const isSelected = localFilters.capacity === cap.id;
                    return (
                      <TouchableOpacity
                        key={cap.id}
                        style={[styles.selectRowCard, isSelected && styles.selectRowCardActive]}
                        onPress={() => setLocalFilters({ ...localFilters, capacity: cap.id })}
                      >
                        <Users size={15} color={isSelected ? '#e11d48' : '#64748b'} />
                        <Text style={[styles.selectRowText, isSelected && styles.selectRowTextActive]}>
                          {cap.label}
                        </Text>
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 8: AMENITIES & DIETARY */}
            {activeTab === 'amenities' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Amenities, Dietary &amp; Tech Specs</Text>
                <Text style={styles.paneHint}>Pick must-have facilities across halls, caterers &amp; studios.</Text>

                <View style={styles.searchInputRow}>
                  <Search size={14} color="#64748b" />
                  <TextInput
                    style={styles.searchField}
                    placeholder="Filter amenities (AC, Drone, Veg, Valet)..."
                    placeholderTextColor="#94a3b8"
                    value={amenitySearch}
                    onChangeText={setAmenitySearch}
                  />
                </View>

                <View style={styles.optionsList}>
                  {filteredAmenities.map((am) => {
                    const isChecked = (localFilters.amenities || []).includes(am);
                    return (
                      <TouchableOpacity
                        key={am}
                        style={[styles.amenityRow, isChecked && styles.amenityRowActive]}
                        onPress={() => toggleAmenity(am)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.checkbox, isChecked && styles.checkboxActive]}>
                          {isChecked && <Check size={12} color="#ffffff" strokeWidth={3} />}
                        </View>
                        <Text style={[styles.amenityText, isChecked && styles.amenityTextActive]}>
                          {am}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 9: TAGS & THEMES */}
            {activeTab === 'tags' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Discovery Tags &amp; Highlights</Text>
                <Text style={styles.paneHint}>
                  Match exact partner keywords &amp; celebration themes ({(localFilters.tags || []).length} active).
                </Text>

                <View style={styles.searchInputRow}>
                  <Search size={14} color="#64748b" />
                  <TextInput
                    style={styles.searchField}
                    placeholder="Search tags (Rooftop, Dhol, Chaat)..."
                    placeholderTextColor="#94a3b8"
                    value={tagSearch}
                    onChangeText={setTagSearch}
                  />
                </View>

                <View style={styles.pillsWrap}>
                  {filteredTags.map((t) => {
                    const active = (localFilters.tags || []).some(
                      (x) => x.toLowerCase() === t.toLowerCase()
                    );
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[styles.pillOption, active && styles.pillOptionActive]}
                        onPress={() => toggleTag(t)}
                      >
                        <Text style={[styles.pillOptionText, active && styles.pillOptionTextActive]}>
                          #{t}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 10: SORT ORDER */}
            {activeTab === 'sort' && (
              <View style={styles.paneSection}>
                <Text style={styles.paneTitle}>Sort Results By</Text>
                <Text style={styles.paneHint}>Arrange results to match your priority.</Text>

                <View style={styles.optionsList}>
                  {SORT_OPTIONS.map((opt) => {
                    const isSelected = localFilters.sortBy === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        style={[styles.selectRowCard, isSelected && styles.selectRowCardActive]}
                        onPress={() => setLocalFilters({ ...localFilters, sortBy: opt.id })}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.selectRowText, isSelected && styles.selectRowTextActive]}>
                            {opt.label}
                          </Text>
                          <Text style={styles.subTagline}>{opt.desc}</Text>
                        </View>
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>
        </View>

        {/* Sticky Bottom CTA Bar */}
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TouchableOpacity style={styles.clearFooterBtn} onPress={handleReset} activeOpacity={0.8}>
            <Text style={styles.clearFooterBtnText}>Clear All</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.applyBtn} onPress={handleApply} activeOpacity={0.85}>
            <Text style={styles.applyBtnText}>
              Apply Filters {totalMatches > 0 ? `(${totalMatches})` : ''}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  filterIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#fff1f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  headerCountBadge: {
    backgroundColor: '#ffe4e6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
  },
  headerCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#e11d48',
  },
  headerSubtitle: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  resetBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitBody: {
    flex: 1,
    flexDirection: 'row',
  },
  leftRail: {
    width: 118,
    maxWidth: 124,
    backgroundColor: '#f1f5f9',
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
  },
  leftTab: {
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    position: 'relative',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 5,
  },
  leftTabActive: {
    backgroundColor: '#ffffff',
  },
  leftActiveBar: {
    position: 'absolute',
    left: 0,
    top: 8,
    bottom: 8,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: '#e11d48',
  },
  leftTabText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
    lineHeight: 15,
  },
  leftTabTextActive: {
    color: '#0f172a',
    fontWeight: '900',
  },
  leftTabCount: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  leftTabCountText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
  },
  rightPane: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  rightPaneContent: {
    padding: 16,
    paddingBottom: 36,
  },
  paneSection: {
    gap: 8,
  },
  paneTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0f172a',
  },
  paneHint: {
    fontSize: 11.5,
    color: '#64748b',
    marginBottom: 8,
    lineHeight: 16,
  },
  subGroupHeading: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#94a3b8',
    letterSpacing: 0.7,
    marginTop: 8,
    marginBottom: 6,
  },
  optionsList: {
    gap: 8,
  },
  selectRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  selectRowCardActive: {
    backgroundColor: '#fff1f2',
    borderColor: '#fda4af',
  },
  rowEmoji: {
    fontSize: 16,
  },
  selectRowText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  selectRowTextActive: {
    color: '#be123c',
    fontWeight: '800',
  },
  subTagline: {
    fontSize: 10.5,
    color: '#64748b',
    marginTop: 2,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  radioCircleActive: {
    borderColor: '#e11d48',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#e11d48',
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  pillOptionActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  pillOptionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  pillOptionTextActive: {
    color: '#ffffff',
  },
  customRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceBox: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  priceBoxLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  priceBoxInput: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
    paddingVertical: 2,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 11,
    height: 42,
    marginBottom: 8,
  },
  searchField: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  gpsToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecdd3',
    backgroundColor: '#fff1f2',
    marginBottom: 8,
  },
  gpsToggleCardActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  gpsToggleText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#be123c',
  },
  amenityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  amenityRowActive: {
    backgroundColor: '#fff1f2',
    borderColor: '#fda4af',
  },
  checkbox: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  checkboxActive: {
    backgroundColor: '#e11d48',
    borderColor: '#e11d48',
  },
  amenityText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    flex: 1,
  },
  amenityTextActive: {
    color: '#be123c',
    fontWeight: '800',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 10,
  },
  clearFooterBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  clearFooterBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#475569',
  },
  applyBtn: {
    flex: 1,
    backgroundColor: '#e11d48',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  applyBtnText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '900',
  },
});
