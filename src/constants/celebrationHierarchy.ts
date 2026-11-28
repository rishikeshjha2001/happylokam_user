export type ServiceCategoryKey =
  | 'ALL'
  | 'VENUE'
  | 'CATERING'
  | 'RESTAURANT'
  | 'PHOTOGRAPHY'
  | 'DJ_MUSIC'
  | 'DECORATION'
  | 'MAKEUP'
  | 'MEHNDI'
  | 'PRIEST_PANDIT'
  | 'CHOREOGRAPHY'
  | 'ENTERTAINER'
  | 'PACKAGE';

export interface OccasionSubCategory {
  id: string;
  label: string;
  icon: string;
  image?: string;
  categoryKey: ServiceCategoryKey;
  matchKeywords: string[];
  tagline?: string;
}

export interface OccasionHierarchy {
  id: string;
  title: string;
  aliases: string[];
  icon: string;
  image?: string;
  badgeTag: string;
  bannerSubtitle: string;
  subCategories: OccasionSubCategory[];
}

export interface PrimaryCelebrationTab {
  id: string;
  label: string;
  icon: string;
  image: string;
}

export const PRIMARY_CELEBRATION_TABS: PrimaryCelebrationTab[] = [
  { id: 'ALL', label: 'All Celebrations', icon: '🌟', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80' },
  { id: 'WEDDING', label: 'Weddings', icon: '👑', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80' },
  { id: 'BIRTHDAY', label: 'Birthdays', icon: '🎂', image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=800&q=80' },
  { id: 'CORPORATE', label: 'Office Events', icon: '💼', image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80' },
  { id: 'HALDI_SANGEET', label: 'Haldi & Sangeet', icon: '💛', image: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=800&q=80' },
  { id: 'ANNIVERSARY', label: 'Anniversary', icon: '💑', image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=800&q=80' },
  { id: 'RESTAURANT', label: 'Restros & Dining', icon: '🍽️', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80' },
  { id: 'CATERING', label: 'Catering Feasts', icon: '🍛', image: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80' },
  { id: 'VENUE', label: 'Venues & Halls', icon: '🏛️', image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80' },
  { id: 'BACHELOR_PARTY', label: 'Bachelor Party', icon: '🎉', image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80' },
  { id: 'KITTY_PARTY', label: 'Kitty Party', icon: '☕', image: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80' },
  { id: 'POOL_PARTY', label: 'Pool Party', icon: '🏊‍♂️', image: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=80' },
  { id: 'FESTIVE_PUJA', label: 'Festive Puja', icon: '🪔', image: 'https://images.unsplash.com/photo-1609234656388-0ff363383899?auto=format&fit=crop&w=800&q=80' },
  { id: 'BABY_SHOWER', label: 'Baby Shower', icon: '👶', image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80' },
  { id: 'REUNION', label: 'Reunions', icon: '🎓', image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80' },
];

export const DEFAULT_ALL_SUBCATEGORIES: OccasionSubCategory[] = [
  { id: 'all-services', label: 'All Services', icon: '✨', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80', categoryKey: 'ALL', matchKeywords: [], tagline: 'Explore all verified services' },
  { id: 'all-venues', label: 'Venues & Halls', icon: '🏛️', image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=600&q=80', categoryKey: 'VENUE', matchKeywords: ['venue', 'banquet', 'hall', 'lawn', 'resort', 'palace'], tagline: 'AC banquets, lawns & resorts' },
  { id: 'all-catering', label: 'Catering Feasts', icon: '🍛', image: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=600&q=80', categoryKey: 'CATERING', matchKeywords: ['catering', 'caterer', 'buffet', 'food', 'plate'], tagline: 'Buffets, live food & sweets' },
  { id: 'all-restro', label: 'Restros & Dining', icon: '🍽️', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80', categoryKey: 'RESTAURANT', matchKeywords: ['restro', 'restaurant', 'cafe', 'lounge', 'dining'], tagline: 'Rooftops, cafes & family dining' },
  { id: 'all-photo', label: 'Photography & Cinema', icon: '📸', image: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=600&q=80', categoryKey: 'PHOTOGRAPHY', matchKeywords: ['photo', 'cinema', 'shoot', 'drone', 'album'], tagline: 'Pre-wedding, 4K video & drones' },
  { id: 'all-dj', label: 'DJ & Live Sound', icon: '🎵', image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80', categoryKey: 'DJ_MUSIC', matchKeywords: ['dj', 'sound', 'dhol', 'music', 'pyro'], tagline: 'Concert sound, dhol & entry FX' },
  { id: 'all-decor', label: 'Themes & Decoration', icon: '🌸', image: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=600&q=80', categoryKey: 'DECORATION', matchKeywords: ['decor', 'decoration', 'floral', 'stage', 'balloon'], tagline: 'Mandap, floral & balloon decor' },
  { id: 'all-makeup', label: 'Bridal Makeup', icon: '💄', image: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=600&q=80', categoryKey: 'MAKEUP', matchKeywords: ['makeup', 'bridal', 'styling', 'makeover'], tagline: 'HD & airbrush bridal makeover' },
  { id: 'all-mehndi', label: 'Mehndi Artists', icon: '🌿', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80', categoryKey: 'MEHNDI', matchKeywords: ['mehndi', 'henna'], tagline: 'Bridal henna & Arabic art' },
  { id: 'all-pandit', label: 'Vedic Pandits', icon: '🪔', image: 'https://images.unsplash.com/photo-1609234656388-0ff363383899?auto=format&fit=crop&w=600&q=80', categoryKey: 'PRIEST_PANDIT', matchKeywords: ['pandit', 'puja', 'vedic', 'hawan'], tagline: 'Vedic rituals, hawan & kathas' },
  { id: 'all-packages', label: 'Curated Packages', icon: '🎁', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80', categoryKey: 'PACKAGE', matchKeywords: ['package', 'planner', 'combo'], tagline: 'Complete event combos & planners' },
];

export const OCCASION_HIERARCHIES: Record<string, OccasionHierarchy> = {
  WEDDING: {
    id: 'WEDDING',
    title: 'Wedding & Reception',
    aliases: ['wedding', 'weddings', 'shaadi', 'vivah', 'reception', 'marriage', 'mandap'],
    icon: '👑',
    badgeTag: '💍 Royal Wedding',
    bannerSubtitle: 'Explore all wedding services: venues, catering, photography, bridal styling & rituals',
    subCategories: [
      { id: 'all-wedding', label: 'All Wedding Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'Complete wedding portfolio' },
      { id: 'wedding-venues', label: 'Mandaps & Venues', icon: '🏰', categoryKey: 'VENUE', matchKeywords: ['venue', 'hall', 'mandap', 'palace', 'lawn', 'resort', 'haveli'], tagline: 'AC banquets, lawns & resorts' },
      { id: 'wedding-catering', label: 'Royal Buffets & Catering', icon: '🍛', categoryKey: 'CATERING', matchKeywords: ['catering', 'food', 'buffet', 'chaat', 'plate', 'veg', 'tandoor'], tagline: 'Grand buffets & live food counters' },
      { id: 'wedding-photo', label: 'Pre-Wedding & 4K Cinema', icon: '📸', categoryKey: 'PHOTOGRAPHY', matchKeywords: ['photo', 'cinema', 'shoot', 'drone', 'album', 'candid', 'teaser'], tagline: 'Cinematic films, 4K drones & albums' },
      { id: 'wedding-makeup', label: 'Bridal Makeup & Styling', icon: '💄', categoryKey: 'MAKEUP', matchKeywords: ['makeup', 'bridal', 'airbrush', 'styling', 'saree', 'makeover'], tagline: 'HD & airbrush bridal makeovers' },
      { id: 'wedding-mehndi', label: 'Bridal Mehndi & Henna', icon: '🌿', categoryKey: 'MEHNDI', matchKeywords: ['mehndi', 'henna', 'mehendi'], tagline: 'Bridal henna & Arabic design' },
      { id: 'wedding-decor', label: 'Mandap & Stage Decor', icon: '🌸', categoryKey: 'DECORATION', matchKeywords: ['decor', 'stage', 'floral', 'varmala', 'backdrop', 'flower'], tagline: 'Floral mandaps & grand stages' },
      { id: 'wedding-dj', label: 'Baraat DJ & Punjabi Dhol', icon: '🎵', categoryKey: 'DJ_MUSIC', matchKeywords: ['dj', 'sound', 'dhol', 'music', 'baraat', 'pyro'], tagline: 'High-bass DJ, live dhol & pyro' },
      { id: 'wedding-pandit', label: 'Vedic Pandits & Hawan', icon: '🪔', categoryKey: 'PRIEST_PANDIT', matchKeywords: ['pandit', 'puja', 'vedic', 'hawan', 'sanskar', 'samagri'], tagline: 'Vedic mantras & sacred pheras' },
      { id: 'wedding-choreo', label: 'Sangeet Choreography', icon: '💃', categoryKey: 'CHOREOGRAPHY', matchKeywords: ['choreo', 'choreographer', 'dance', 'performance'], tagline: 'Sangeet dance routines & performers' },
      { id: 'wedding-packages', label: 'Complete Wedding Combos', icon: '🎁', categoryKey: 'PACKAGE', matchKeywords: ['package', 'planner', 'combo', 'bundled'], tagline: 'All-inclusive celebration packages' },
    ],
  },
  BIRTHDAY: {
    id: 'BIRTHDAY',
    title: 'Birthday Parties',
    aliases: ['birthday', 'birthdays', 'bday', 'janamdin', 'fiesta', 'party'],
    icon: '🎂',
    badgeTag: '🎈 Birthday Fiesta',
    bannerSubtitle: 'Curated party venues, custom theme cakes, balloon setups & entertainment',
    subCategories: [
      { id: 'all-bday', label: 'All Birthday Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All birthday party services' },
      { id: 'bday-venues', label: 'Party Cafes & Venues', icon: '🎈', categoryKey: 'VENUE', matchKeywords: ['venue', 'cafe', 'rooftop', 'pool', 'playzone', 'hall'], tagline: 'Rooftops, cafes & playzones' },
      { id: 'bday-cakes-food', label: 'Theme Cakes & Buffets', icon: '🎂', categoryKey: 'CATERING', matchKeywords: ['cake', 'catering', 'food', 'snacks', 'dessert', 'buffet'], tagline: 'Custom cakes & party buffets' },
      { id: 'bday-decor', label: 'Balloon & Theme Decor', icon: '🎈', categoryKey: 'DECORATION', matchKeywords: ['decor', 'balloon', 'theme', 'marquee', 'backdrop'], tagline: 'Balloon arches & marquee setups' },
      { id: 'bday-dj-host', label: 'Party DJ & Games Host', icon: '🎵', categoryKey: 'DJ_MUSIC', matchKeywords: ['dj', 'host', 'anchor', 'games', 'sound', 'emcee'], tagline: 'Party DJ, games & fun emcees' },
      { id: 'bday-photo', label: 'Party Photo & Reels', icon: '📸', categoryKey: 'PHOTOGRAPHY', matchKeywords: ['photo', 'shoot', 'reels', 'booth', 'photographer'], tagline: 'Party photography & reels' },
      { id: 'bday-magic-fun', label: 'Magicians & Kids Fun', icon: '🪄', categoryKey: 'ENTERTAINER', matchKeywords: ['magic', 'magician', 'mascot', 'tattoo', 'entertainer', 'puppet'], tagline: 'Magicians, mascots & face tattoos' },
      { id: 'bday-packages', label: 'All-in-One Birthday Combos', icon: '🎁', categoryKey: 'PACKAGE', matchKeywords: ['package', 'combo', 'bundle'], tagline: 'Complete birthday party combos' },
    ],
  },
  CORPORATE: {
    id: 'CORPORATE',
    title: 'Corporate & Office Events',
    aliases: ['corporate', 'office', 'office events', 'conference', 'seminar', 'annual meet', 'townhall', 'business', 'work'],
    icon: '💼',
    badgeTag: '💼 Corporate Event',
    bannerSubtitle: 'Professional conference halls, AV audio/projectors & executive dining',
    subCategories: [
      { id: 'all-corp', label: 'All Corporate Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All corporate event services' },
      { id: 'corp-venues', label: 'Conference & Boardrooms', icon: '🏢', categoryKey: 'VENUE', matchKeywords: ['conference', 'banquet', 'ballroom', 'boardroom', 'hall', 'auditorium'], tagline: 'Auditoriums & conference halls' },
      { id: 'corp-av-sound', label: 'AV Projectors & Mic Sound', icon: '📽️', categoryKey: 'DJ_MUSIC', matchKeywords: ['av', 'projector', 'mic', 'podium', 'sound', 'led screen'], tagline: 'Projectors, cordless mics & sound' },
      { id: 'corp-buffet', label: 'Executive Lunch & Hi-Tea', icon: '🍽️', categoryKey: 'CATERING', matchKeywords: ['lunch', 'hi-tea', 'buffet', 'catering', 'snacks', 'box meal'], tagline: 'Executive buffets & high-tea snacks' },
      { id: 'corp-photo', label: 'Corporate Shoots & Headshots', icon: '📸', categoryKey: 'PHOTOGRAPHY', matchKeywords: ['photo', 'corporate', 'conference', 'headshot'], tagline: 'Keynote coverage & headshots' },
      { id: 'corp-host', label: 'Emcee & Team Anchors', icon: '🎤', categoryKey: 'ENTERTAINER', matchKeywords: ['emcee', 'host', 'anchor', 'moderator'], tagline: 'Professional corporate emcees' },
      { id: 'corp-bands', label: 'Gala Night Live Bands', icon: '🎸', categoryKey: 'DJ_MUSIC', matchKeywords: ['band', 'live', 'acoustic', 'music', 'gala'], tagline: 'Live acoustic bands & gala music' },
      { id: 'corp-packages', label: 'Corporate Event Packages', icon: '🎁', categoryKey: 'PACKAGE', matchKeywords: ['package', 'corporate combo'], tagline: 'All-inclusive corporate bundles' },
    ],
  },
  HALDI_SANGEET: {
    id: 'HALDI_SANGEET',
    title: 'Haldi & Sangeet',
    aliases: ['haldi', 'sangeet', 'mehendi night', 'ladies sangeet', 'phoolon ki haldi'],
    icon: '💛',
    badgeTag: '💛 Haldi & Sangeet',
    bannerSubtitle: 'Vibrant yellow florals, dhol beats, choreographers & festive delicacies',
    subCategories: [
      { id: 'all-haldi', label: 'All Haldi & Sangeet', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All pre-wedding celebrations' },
      { id: 'haldi-venues', label: 'Open Lawn & Poolside Venues', icon: '🏖️', categoryKey: 'VENUE', matchKeywords: ['lawn', 'pool', 'venue', 'garden'], tagline: 'Poolside decks & sunny lawns' },
      { id: 'haldi-decor', label: 'Phoolon Ki Haldi Decor', icon: '🌼', categoryKey: 'DECORATION', matchKeywords: ['decor', 'haldi', 'marigold', 'yellow', 'urli', 'floral'], tagline: 'Marigold urli & floral backdrops' },
      { id: 'sangeet-dj-dhol', label: 'Sangeet DJ & Dhol Troupe', icon: '🎶', categoryKey: 'DJ_MUSIC', matchKeywords: ['dj', 'dhol', 'music', 'sound', 'sangeet'], tagline: 'High-energy dhol & party DJ' },
      { id: 'sangeet-dance', label: 'Choreography & Troupe', icon: '💃', categoryKey: 'CHOREOGRAPHY', matchKeywords: ['choreo', 'choreographer', 'dance', 'performance'], tagline: 'Dance choreography routines' },
      { id: 'haldi-catering', label: 'Live Chaat & Street Food', icon: '🍛', categoryKey: 'CATERING', matchKeywords: ['chaat', 'food', 'catering', 'pani puri', 'street food'], tagline: 'Live chaat stalls & festive bites' },
      { id: 'haldi-mehndi', label: 'Guest Mehndi Artists', icon: '🌿', categoryKey: 'MEHNDI', matchKeywords: ['mehndi', 'henna'], tagline: 'Henna for family & bridesmaids' },
    ],
  },
  ANNIVERSARY: {
    id: 'ANNIVERSARY',
    title: 'Anniversary & Romance',
    aliases: ['anniversary', 'salgirah', 'couple', 'romantic', 'proposal'],
    icon: '💑',
    badgeTag: '💑 Romantic Celebration',
    bannerSubtitle: 'Intimate candlelight dinners, violin music, romantic rooftop suites & decor',
    subCategories: [
      { id: 'all-anni', label: 'All Anniversary Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All romantic services' },
      { id: 'anni-venues', label: 'Romantic Rooftop Venues', icon: '🌹', categoryKey: 'VENUE', matchKeywords: ['rooftop', 'cabana', 'candlelight', 'dining', 'private'], tagline: 'Rooftops & private dining cabanas' },
      { id: 'anni-music', label: 'Violin & Acoustic Music', icon: '🎻', categoryKey: 'DJ_MUSIC', matchKeywords: ['violin', 'acoustic', 'singer', 'unplugged', 'music'], tagline: 'Live acoustic serenade & violin' },
      { id: 'anni-decor', label: 'Candlelight & Floral Decor', icon: '✨', categoryKey: 'DECORATION', matchKeywords: ['candle', 'rose', 'fairy lights', 'decor', 'marquee'], tagline: 'Rose petal carpets & candlelight' },
      { id: 'anni-dining', label: 'Couple Dining & Custom Cakes', icon: '🍰', categoryKey: 'CATERING', matchKeywords: ['dining', 'cake', 'dinner', 'dessert'], tagline: 'Private 3-course dinners & cakes' },
      { id: 'anni-photo', label: 'Couple Portraits & Films', icon: '📸', categoryKey: 'PHOTOGRAPHY', matchKeywords: ['photo', 'couple', 'shoot', 'film'], tagline: 'Cinematic anniversary portraits' },
    ],
  },
  RESTAURANT: {
    id: 'RESTAURANT',
    title: 'Restaurants, Cafes & Restros',
    aliases: ['restro', 'restaurant', 'restaurants', 'cafe', 'cafes', 'lounge', 'dining', 'bistro', 'food court', 'bar', 'eatery'],
    icon: '🍽️',
    badgeTag: '🍽️ Restros & Dining',
    bannerSubtitle: 'Handpicked dining hotspots, rooftop lounges, party cafes & family restaurants',
    subCategories: [
      { id: 'all-restro', label: 'All Restros & Cafes', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All dining destinations' },
      { id: 'fine-dining', label: 'Family Restros & Fine Dining', icon: '🍷', categoryKey: 'RESTAURANT', matchKeywords: ['restaurant', 'dining', 'family', 'pure veg', 'multi-cuisine', 'delicacy'], tagline: 'Family dining & signature food' },
      { id: 'rooftop-lounges', label: 'Rooftop Lounges & Cafes', icon: '🍸', categoryKey: 'RESTAURANT', matchKeywords: ['rooftop', 'lounge', 'bar', 'pub', 'dj', 'night', 'cafe'], tagline: 'Cocktail lounges & sunset cafes' },
      { id: 'private-party-sections', label: 'Private Dining & Party Sections', icon: '🎉', categoryKey: 'VENUE', matchKeywords: ['private', 'hall', 'party hall', 'section', 'cabin', 'table'], tagline: 'Private party cabins & tables' },
      { id: 'buffet-meals', label: 'Buffet & Unlimited Feasts', icon: '🍛', categoryKey: 'CATERING', matchKeywords: ['buffet', 'unlimited', 'thali', 'plate', 'bbq'], tagline: 'Unlimited buffet thalis & feasts' },
    ],
  },
  CATERING: {
    id: 'CATERING',
    title: 'Catering & Food Services',
    aliases: ['catering', 'caterer', 'caterers', 'halwai', 'food service', 'buffet', 'food catering', 'cater'],
    icon: '🍛',
    badgeTag: '🍛 Master Caterers',
    bannerSubtitle: 'Lavish wedding buffets, live chaat stalls, BBQ counters, pure veg & Mughlai delicacies',
    subCategories: [
      { id: 'all-catering', label: 'All Catering Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All catering menus & styles' },
      { id: 'royal-buffets', label: 'Wedding Royal Buffets', icon: '👑', categoryKey: 'CATERING', matchKeywords: ['wedding', 'royal', 'buffet', 'dinner', 'reception'], tagline: 'Multi-course reception buffets' },
      { id: 'live-stalls', label: 'Live Chaat & Tandoor Stalls', icon: '🍢', categoryKey: 'CATERING', matchKeywords: ['chaat', 'live', 'street', 'tandoor', 'bbq', 'snack'], tagline: 'Live street chaat & hot tandoor' },
      { id: 'pure-veg', label: '100% Pure Veg & Satvik', icon: '🥥', categoryKey: 'CATERING', matchKeywords: ['pure veg', 'jain', 'satvik', 'veg only', 'veg'], tagline: 'Pure veg & satvik preparations' },
      { id: 'mughlai-special', label: 'Mughlai & Non-Veg Special', icon: '🍗', categoryKey: 'CATERING', matchKeywords: ['non veg', 'biryani', 'mughlai', 'chicken', 'mutton'], tagline: 'Dum biryani & rich curries' },
      { id: 'desserts', label: 'Artisan Sweets & Desserts', icon: '🍨', categoryKey: 'CATERING', matchKeywords: ['sweet', 'mithai', 'dessert', 'ice cream', 'cake'], tagline: 'Artisan mithai & dessert bars' },
    ],
  },
  VENUE: {
    id: 'VENUE',
    title: 'Venues & Banquet Halls',
    aliases: ['venue', 'venues', 'banquet', 'banquets', 'hall', 'halls', 'marriage lawn', 'resort', 'palace'],
    icon: '🏛️',
    badgeTag: '🏛️ Grand Venues',
    bannerSubtitle: 'Grand AC banquet halls, royal marriage lawns, luxury resorts & party venues',
    subCategories: [
      { id: 'all-venues', label: 'All Venues', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All verified celebration spaces' },
      { id: 'ac-banquets', label: 'Grand AC Banquet Halls', icon: '❄️', categoryKey: 'VENUE', matchKeywords: ['ac', 'banquet', 'hall', 'indoor'], tagline: 'Centrally AC pillarless banquets' },
      { id: 'marriage-lawns', label: 'Spacious Open Lawns', icon: '🌿', categoryKey: 'VENUE', matchKeywords: ['lawn', 'open', 'garden', 'farmhouse'], tagline: 'Lush open gardens & farmhouses' },
      { id: 'heritage-resorts', label: 'Heritage Resorts & Palaces', icon: '🏰', categoryKey: 'VENUE', matchKeywords: ['palace', 'resort', 'haveli', 'heritage'], tagline: 'Royal havelis & luxury resorts' },
      { id: 'rooftop-venues', label: 'Rooftop & Poolside Venues', icon: '🏊‍♂️', categoryKey: 'VENUE', matchKeywords: ['pool', 'rooftop', 'terrace'], tagline: 'Scenic terraces & pool decks' },
    ],
  },
  BACHELOR_PARTY: {
    id: 'BACHELOR_PARTY',
    title: 'Bachelor & Bachelorette',
    aliases: ['bachelor', 'bachelorette', 'spinster', 'squad party', 'stag'],
    icon: '🎉',
    badgeTag: '🎉 Squad Bash',
    bannerSubtitle: 'Private villas, pool farmhouses, cocktail lounges & high-energy party DJs',
    subCategories: [
      { id: 'all-bachelor', label: 'All Bachelor Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All squad party services' },
      { id: 'bachelor-villas', label: 'Private Pool Villas & Lawns', icon: '🏊‍♂️', categoryKey: 'VENUE', matchKeywords: ['villa', 'pool', 'farmhouse', 'lawn', 'resort'], tagline: 'Private villas with swimming pools' },
      { id: 'bachelor-lounges', label: 'Cocktail Lounges & VIP Tables', icon: '🍸', categoryKey: 'RESTAURANT', matchKeywords: ['lounge', 'bar', 'club', 'table', 'restro'], tagline: 'Reserved lounge tables & bars' },
      { id: 'bachelor-dj', label: 'Private Party DJ & Sound', icon: '🎵', categoryKey: 'DJ_MUSIC', matchKeywords: ['dj', 'sound', 'laser', 'bass'], tagline: 'EDM & party sound systems' },
      { id: 'bachelor-bbq', label: 'Barbecue & Grill Buffets', icon: '🍢', categoryKey: 'CATERING', matchKeywords: ['bbq', 'grill', 'snacks', 'buffet'], tagline: 'Smoky live BBQ & finger foods' },
    ],
  },
  KITTY_PARTY: {
    id: 'KITTY_PARTY',
    title: 'Kitty Parties & Ladies Gatherings',
    aliases: ['kitty', 'kitty party', 'ladies meet', 'women gathering', 'hi tea party'],
    icon: '☕',
    badgeTag: '☕ Ladies Soiree',
    bannerSubtitle: 'Cozy party cafes, private restro cabins, high-tea bites & games',
    subCategories: [
      { id: 'all-kitty', label: 'All Kitty Party Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All kitty party offerings' },
      { id: 'kitty-cafes', label: 'Cozy Cafes & Restro Cabins', icon: '🍰', categoryKey: 'RESTAURANT', matchKeywords: ['cafe', 'restro', 'cabin', 'private'], tagline: 'Chic cafes & private dining cabins' },
      { id: 'kitty-hitea', label: 'Hi-Tea & Finger Food Buffets', icon: '☕', categoryKey: 'CATERING', matchKeywords: ['hi-tea', 'tea', 'snacks', 'sliders', 'mocktail'], tagline: 'High-tea snacks & mocktails' },
      { id: 'kitty-decor', label: 'Pastel Floral Decor & Photo Walls', icon: '🌸', categoryKey: 'DECORATION', matchKeywords: ['decor', 'pastel', 'floral', 'backdrop'], tagline: 'Pastel backdrops & photo corners' },
      { id: 'kitty-games', label: 'Games Host & Music', icon: '🎶', categoryKey: 'DJ_MUSIC', matchKeywords: ['host', 'games', 'music', 'anchor'], tagline: 'Tambola hosts & light acoustics' },
    ],
  },
  POOL_PARTY: {
    id: 'POOL_PARTY',
    title: 'Pool Parties & Farmhouse Bashes',
    aliases: ['pool party', 'poolside', 'pool', 'farmhouse bash', 'summer party'],
    icon: '🏊‍♂️',
    badgeTag: '🏊‍♂️ Pool Bash',
    bannerSubtitle: 'Scenic swimming pools, open lawns, poolside barbecue & summer beats',
    subCategories: [
      { id: 'all-pool', label: 'All Pool Party Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All pool bash offerings' },
      { id: 'pool-lawns', label: 'Poolside Lawns & Farmhouses', icon: '🏖️', categoryKey: 'VENUE', matchKeywords: ['pool', 'lawn', 'farmhouse', 'resort'], tagline: 'Private pool lawns & decks' },
      { id: 'pool-bbq', label: 'Live Barbecue & Chilled Mocktails', icon: '🍢', categoryKey: 'CATERING', matchKeywords: ['bbq', 'barbecue', 'grill', 'mocktail'], tagline: 'Live grill & pool mocktails' },
      { id: 'pool-dj', label: 'Poolside DJ & Weatherproof Sound', icon: '🎵', categoryKey: 'DJ_MUSIC', matchKeywords: ['dj', 'music', 'sound', 'poolside'], tagline: 'Sundowner beats & party music' },
      { id: 'pool-decor', label: 'Hawaiian & Summer Theme Decor', icon: '🌺', categoryKey: 'DECORATION', matchKeywords: ['hawaiian', 'tropical', 'decor', 'floats'], tagline: 'Tropical balloons & pool floats' },
    ],
  },
  FESTIVE_PUJA: {
    id: 'FESTIVE_PUJA',
    title: 'Festive Puja & Katha',
    aliases: ['puja', 'pooja', 'katha', 'havan', 'hawan', 'festive', 'griha pravesh', 'rudrabhishek'],
    icon: '🪔',
    badgeTag: '🪔 Vedic Puja',
    bannerSubtitle: 'Experienced Vedic Pandits, complete Hawan samagri kits & satvik pure-veg food',
    subCategories: [
      { id: 'all-puja', label: 'All Puja Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All puja & katha offerings' },
      { id: 'puja-pandit', label: 'Vedic Acharya & Pandits', icon: '🪔', categoryKey: 'PRIEST_PANDIT', matchKeywords: ['pandit', 'acharya', 'vedic', 'puja', 'katha'], tagline: 'Vedic scholars & purohits' },
      { id: 'puja-food', label: 'Satvik & Pure Veg Feasts', icon: '🥥', categoryKey: 'CATERING', matchKeywords: ['satvik', 'veg', 'bhojan', 'prasad', 'catering'], tagline: 'Pure satvik feasts & prasadam' },
      { id: 'puja-decor', label: 'Temple Style Floral Decor', icon: '🌸', categoryKey: 'DECORATION', matchKeywords: ['temple', 'marigold', 'floral', 'banana leaf', 'decor'], tagline: 'Marigold & banana leaf mandaps' },
    ],
  },
  BABY_SHOWER: {
    id: 'BABY_SHOWER',
    title: 'Baby Shower & Naming Ceremonies',
    aliases: ['baby shower', 'godh bharai', 'naamkaran', 'naming ceremony', 'cradle ceremony'],
    icon: '👶',
    badgeTag: '👶 Baby Shower',
    bannerSubtitle: 'Intimate halls, decorated floral cradles, pastel balloon arches & family feasts',
    subCategories: [
      { id: 'all-baby', label: 'All Baby Shower Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All baby shower offerings' },
      { id: 'baby-venues', label: 'Intimate Party Venues & Cafes', icon: '🎈', categoryKey: 'VENUE', matchKeywords: ['hall', 'cafe', 'intimate', 'venue'], tagline: 'Intimate halls & garden spaces' },
      { id: 'baby-decor', label: 'Pastel Balloon & Cradle Decor', icon: '🌸', categoryKey: 'DECORATION', matchKeywords: ['cradle', 'balloon', 'pastel', 'decor'], tagline: 'Floral cradles & pastel arches' },
      { id: 'baby-food', label: 'Custom Baby Theme Cakes & Food', icon: '🎂', categoryKey: 'CATERING', matchKeywords: ['cake', 'catering', 'food', 'buffet'], tagline: 'Theme cakes & family feasts' },
      { id: 'baby-photo', label: 'Family Portrait Photography', icon: '📸', categoryKey: 'PHOTOGRAPHY', matchKeywords: ['photo', 'portrait', 'shoot'], tagline: 'Maternity & baby blessings shoots' },
      { id: 'baby-pandit', label: 'Vedic Acharya for Naamkaran', icon: '🪔', categoryKey: 'PRIEST_PANDIT', matchKeywords: ['pandit', 'naamkaran', 'puja'], tagline: 'Vedic rituals & naming ceremony' },
    ],
  },
  REUNION: {
    id: 'REUNION',
    title: 'Reunions & Farewell Parties',
    aliases: ['reunion', 'farewell', 'alumni', 'batch party', 'college farewell', 'school reunion'],
    icon: '🎓',
    badgeTag: '🎓 Nostalgic Reunion',
    bannerSubtitle: 'Spacious party venues, nostalgic photo corners, banquet feasts & dance DJs',
    subCategories: [
      { id: 'all-reunion', label: 'All Reunion Services', icon: '✨', categoryKey: 'ALL', matchKeywords: [], tagline: 'All reunion celebrations' },
      { id: 'reunion-venues', label: 'Banquet Halls & Party Lounges', icon: '🏢', categoryKey: 'VENUE', matchKeywords: ['hall', 'lounge', 'restro', 'venue'], tagline: 'Banquet halls & rooftop lounges' },
      { id: 'reunion-dj', label: 'Retro & Bollywood Reunion DJ', icon: '🎵', categoryKey: 'DJ_MUSIC', matchKeywords: ['dj', 'sound', 'music', 'bollywood'], tagline: 'Retro classics & Bollywood beats' },
      { id: 'reunion-buffet', label: 'Multi-Cuisine Buffet Dinners', icon: '🍽️', categoryKey: 'CATERING', matchKeywords: ['buffet', 'catering', 'dinner', 'snacks'], tagline: 'Grand multi-cuisine buffets' },
      { id: 'reunion-booth', label: 'Nostalgia Photo Booth & Wall', icon: '📸', categoryKey: 'DECORATION', matchKeywords: ['booth', 'memory', 'photo wall', 'decor'], tagline: 'Memory walls & instant photo booths' },
    ],
  },
};

export const CATEGORY_IMAGE_MAP: Record<string, string> = {
  ALL: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80',
  VENUE: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=600&q=80',
  CATERING: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=600&q=80',
  RESTAURANT: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80',
  PHOTOGRAPHY: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=600&q=80',
  DJ_MUSIC: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80',
  DECORATION: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=600&q=80',
  MAKEUP: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=600&q=80',
  MEHNDI: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
  PRIEST_PANDIT: 'https://images.unsplash.com/photo-1609234656388-0ff363383899?auto=format&fit=crop&w=600&q=80',
  CHOREOGRAPHY: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=600&q=80',
  ENTERTAINER: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=600&q=80',
  PACKAGE: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=600&q=80',
};

export function getSubCategoryImage(sub: OccasionSubCategory): string {
  if (sub.image) return sub.image;
  return CATEGORY_IMAGE_MAP[sub.categoryKey] || CATEGORY_IMAGE_MAP.ALL;
}

/**
 * Detects whether the active category or current search query matches an Occasion.
 */
export function detectOccasion(query: string = '', category: string = ''): OccasionHierarchy | null {
  const qClean = (query || '').toLowerCase().trim();
  const catClean = (category || '').toLowerCase().trim();
  if (!qClean && !catClean) return null;

  // Direct ID check first
  for (const hierarchy of Object.values(OCCASION_HIERARCHIES)) {
    if (hierarchy.id.toLowerCase() === catClean || hierarchy.id.toLowerCase() === qClean) {
      return hierarchy;
    }
    if (hierarchy.title.toLowerCase() === catClean || hierarchy.title.toLowerCase() === qClean) {
      return hierarchy;
    }
  }

  // Combined substring check
  const combined = `${qClean} ${catClean}`.trim();
  for (const hierarchy of Object.values(OCCASION_HIERARCHIES)) {
    if (combined.includes(hierarchy.id.toLowerCase()) || combined.includes(hierarchy.title.toLowerCase())) {
      return hierarchy;
    }
    for (const alias of hierarchy.aliases) {
      if (combined.includes(alias.toLowerCase())) {
        return hierarchy;
      }
    }
  }

  return null;
}
