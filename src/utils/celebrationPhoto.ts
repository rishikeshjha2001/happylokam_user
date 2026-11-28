import { resolvePhotoUri } from './photo';

export const FALLBACK_CELEBRATION_PHOTOS = [
  require('../../assets/wedding_hero.jpg'),
  require('../../assets/hero_wedding_rings.jpg'),
  require('../../assets/hero_vedic_vivah.jpg'),
  require('../../assets/wedding_1.jpg'),
  require('../../assets/wedding_2.jpg'),
  require('../../assets/wedding_3.jpg'),
  require('../../assets/birthday_hero.jpg'),
  require('../../assets/hero_corporate_events.jpg'),
  require('../../assets/hero_birthday_throne.jpg'),
];

export const getItemCelebrationPhoto = (item: any) => {
  const uri = resolvePhotoUri(item?.image || item?.imageUrl || item?.images);
  if (uri) {
    return { uri, source: null, isVendorPhoto: true };
  }
  const typeStr = `${item?.type || ''} ${item?.category || ''} ${item?.title || ''} ${item?.name || ''} ${item?.sectionTitle || ''}`.toLowerCase();
  if (typeStr.includes('birthday') || typeStr.includes('cake') || typeStr.includes('kid')) {
    return { uri: null, source: require('../../assets/birthday_hero.jpg'), isVendorPhoto: false };
  }
  if (typeStr.includes('corporate') || typeStr.includes('dj') || typeStr.includes('music')) {
    return { uri: null, source: require('../../assets/hero_corporate_events.jpg'), isVendorPhoto: false };
  }
  if (typeStr.includes('vivah') || typeStr.includes('puja') || typeStr.includes('pandit') || typeStr.includes('mandap')) {
    return { uri: null, source: require('../../assets/hero_vedic_vivah.jpg'), isVendorPhoto: false };
  }
  if (typeStr.includes('ring') || typeStr.includes('engagement') || typeStr.includes('sangeet')) {
    return { uri: null, source: require('../../assets/hero_wedding_rings.jpg'), isVendorPhoto: false };
  }
  if (typeStr.includes('catering') || typeStr.includes('chaat') || typeStr.includes('food') || typeStr.includes('tandoor')) {
    return { uri: null, source: require('../../assets/wedding_2.jpg'), isVendorPhoto: false };
  }
  const idStr = String(item?.id || item?.title || item?.name || 'item');
  let hash = 0;
  for (let i = 0; i < idStr.length; i++) {
    hash = (hash * 31 + idStr.charCodeAt(i)) >>> 0;
  }
  return {
    uri: null,
    source: FALLBACK_CELEBRATION_PHOTOS[hash % FALLBACK_CELEBRATION_PHOTOS.length],
    isVendorPhoto: false,
  };
};
