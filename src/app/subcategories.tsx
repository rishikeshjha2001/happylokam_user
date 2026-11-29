import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ChevronRight,
  Sparkles,
  Search,
  CheckCircle2,
  Grid,
} from 'lucide-react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect } from 'react-native-svg';
import {
  OCCASION_HIERARCHIES,
  DEFAULT_ALL_SUBCATEGORIES,
  PRIMARY_CELEBRATION_TABS,
  OccasionSubCategory,
} from '../constants/celebrationHierarchy';
import { getItemCelebrationPhoto } from '../utils/celebrationPhoto';
import { getAdminCustomCategories, AdminCustomCategory } from '../services/adminSections';
import HappylokamWatermark from '../components/HappylokamWatermark';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 44) / 2;

export default function SubcategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ celebration?: string; title?: string; categoryId?: string }>();

  const [adminCategories, setAdminCategories] = useState<AdminCustomCategory[]>([]);

  useEffect(() => {
    getAdminCustomCategories().then((cats) => {
      if (cats && Array.isArray(cats)) setAdminCategories(cats);
    });
  }, []);

  const celebrationKey = useMemo(() => {
    const raw = (params.celebration || 'WEDDING').toUpperCase();
    if (OCCASION_HIERARCHIES[raw]) return raw;
    const found = Object.keys(OCCASION_HIERARCHIES).find(
      (k) => k.includes(raw) || raw.includes(k)
    );
    return found || 'WEDDING';
  }, [params.celebration]);

  const matchedAdminCat = useMemo(() => {
    if (params.categoryId) {
      const byId = adminCategories.find((c) => c.id === params.categoryId);
      if (byId) return byId;
    }
    return adminCategories.find(
      (c) =>
        c.id === celebrationKey ||
        c.name.toUpperCase() === celebrationKey ||
        (params.title && c.name.toLowerCase() === params.title.toLowerCase())
    );
  }, [adminCategories, params.categoryId, params.title, celebrationKey]);

  const hierarchy = useMemo(() => {
    return OCCASION_HIERARCHIES[celebrationKey] || OCCASION_HIERARCHIES.WEDDING;
  }, [celebrationKey]);

  const subCategories: OccasionSubCategory[] = useMemo(() => {
    if (matchedAdminCat && matchedAdminCat.subCategories && matchedAdminCat.subCategories.length > 0) {
      return matchedAdminCat.subCategories.map((s) => ({
        id: s.id,
        label: s.name,
        icon: s.icon || '✨',
        tagline: s.tagline || '',
        categoryKey: (s.categoryKey as any) || 'VENUE',
        image: s.image || matchedAdminCat.image,
        matchKeywords: [s.name.toLowerCase()],
      }));
    }
    if (hierarchy?.subCategories && hierarchy.subCategories.length > 0) {
      return hierarchy.subCategories;
    }
    return DEFAULT_ALL_SUBCATEGORIES;
  }, [matchedAdminCat, hierarchy]);

  const handleSubCategoryPress = (sub: OccasionSubCategory) => {
    router.push({
      pathname: '/subcategory-items',
      params: {
        celebration: celebrationKey,
        subCategory: sub.id,
        subCategoryLabel: sub.label,
        subCategoryIcon: sub.icon,
        subCategoryTagline: sub.tagline || '',
        categoryKey: sub.categoryKey,
      },
    });
  };

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 44) }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleGoBack}
          activeOpacity={0.8}
        >
          <ArrowLeft size={22} color="#0f172a" strokeWidth={2.4} />
        </TouchableOpacity>

        <View style={styles.brandRow}>
          <Text style={styles.brandText}>happylokam</Text>
        </View>

        <TouchableOpacity
          style={styles.searchBtn}
          onPress={() => router.push({ pathname: '/(tabs)/explore', params: { celebration: celebrationKey } })}
          activeOpacity={0.8}
        >
          <Search size={20} color="#0f172a" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Category Hero Banner */}
        <View style={styles.heroBanner}>
          <View style={styles.badgePill}>
            <Text style={styles.badgePillText}>{hierarchy.badgeTag || `${hierarchy.icon} Curated Category`}</Text>
          </View>
          <Text style={styles.heroTitle}>{params.title || hierarchy.title}</Text>
          <Text style={styles.heroSubtitle}>{hierarchy.bannerSubtitle}</Text>
          <View style={styles.statsRow}>
            <View style={styles.statDot} />
            <Text style={styles.statText}>{subCategories.length} Verified Subcategories Available</Text>
          </View>
        </View>

        {/* Subcategories Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Choose a Service to Explore</Text>
          <Text style={styles.sectionSub}>Select an area to view items, menus & verified pricing</Text>
        </View>

        {/* 2-Column Grid */}
        <View style={styles.gridContainer}>
          {subCategories.map((sub, index) => {
            const photoRes = getItemCelebrationPhoto({
              category: sub.categoryKey,
              occasion: celebrationKey,
              name: sub.label,
              title: sub.label,
            });
            const customUri = (sub as any).image;
            const imageSource = customUri && typeof customUri === 'string' && (customUri.startsWith('http://') || customUri.startsWith('https://'))
              ? { uri: customUri }
              : (photoRes.uri ? { uri: photoRes.uri } : photoRes.source);

            return (
              <TouchableOpacity
                key={`${sub.id}-${index}`}
                style={styles.subCard}
                onPress={() => handleSubCategoryPress(sub)}
                activeOpacity={0.92}
              >
                {/* Photo Header */}
                <View style={styles.cardImageWrapper}>
                  <Image
                    source={imageSource}
                    style={styles.cardImage}
                    resizeMode="cover"
                  />
                  {/* Glassmorphic Gradient */}
                  <View style={styles.cardImageOverlay} />

                  {/* SVG Gloss Highlight */}
                  <View style={(StyleSheet.absoluteFill as any)} pointerEvents="none">
                    <Svg width="100%" height="50">
                      <Defs>
                        <SvgLinearGradient id={`subGloss_${sub.id}_${index}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
                          <Stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
                        </SvgLinearGradient>
                      </Defs>
                      <Rect x="0" y="0" width="100%" height="50" fill={`url(#subGloss_${sub.id}_${index})`} />
                    </Svg>
                  </View>

                  {/* Watermark */}
                  <HappylokamWatermark size="small" />

                  {/* Icon Badge */}
                  <View style={styles.cardIconBadge}>
                    <Text style={{ fontSize: 16 }}>{sub.icon}</Text>
                  </View>
                </View>

                {/* Content */}
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {sub.label}
                  </Text>
                  {Boolean(sub.tagline) && (
                    <Text style={styles.cardTagline} numberOfLines={2}>
                      {sub.tagline}
                    </Text>
                  )}

                  <View style={styles.cardActionRow}>
                    <Text style={styles.cardActionText}>View Services</Text>
                    <ChevronRight size={13} color="#e11d48" strokeWidth={2.4} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    zIndex: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#e11d48',
    letterSpacing: -0.5,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  heroBanner: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ffe4e6',
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  badgePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffe4e6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecdd3',
    marginBottom: 8,
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#e11d48',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
    marginBottom: 10,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  statDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  statText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  sectionHeader: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  subCard: {
    width: CARD_WIDTH,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  cardImageWrapper: {
    width: '100%',
    height: 120,
    backgroundColor: '#0f172a',
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardImageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
  },
  cardIconBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  cardContent: {
    padding: 12,
    justifyContent: 'space-between',
    minHeight: 100,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 18,
    marginBottom: 4,
  },
  cardTagline: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 15,
    marginBottom: 8,
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f8fafc',
  },
  cardActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#e11d48',
  },
});
