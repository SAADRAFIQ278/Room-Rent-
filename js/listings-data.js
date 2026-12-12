/**
 * RoomRent — Listings Data Store
 * Premium Editorial Real Estate Edition
 *
 * All demo listings feature:
 *   - Verified local photographic assets (in images/listings/)
 *   - Curated 3-view photo galleries (bedroom, study nook, washroom/living)
 *   - Standardized PKR rents (both numeric `rentPKR` and `rent_pkr` for 100% compatibility)
 *   - Transparent student amenities, verified utility backups, and walk-times to campuses
 *   - Primary university hubs: Peshawar, Islamabad, Lahore, Karachi
 */

'use strict';

/**
 * Standardized Pakistani Rupee Currency Formatter
 * Formats: 15000 -> "15,000", "12000" -> "12,000"
 * @param {number|string} amount
 * @returns {string}
 */
export function formatPKR(amount) {
  const num = typeof amount === 'number' ? amount : parseFloat(amount);
  if (isNaN(num) || num <= 0) return '10,000';
  return num.toLocaleString('en-PK');
}

/**
 * Robust listing rent extractor (supports both rentPKR and rent_pkr)
 * @param {object} listing
 * @returns {number}
 */
export function getListingRent(listing) {
  if (!listing) return 10000;
  if (typeof listing.rentPKR === 'number') return listing.rentPKR;
  if (typeof listing.rent_pkr === 'number') return listing.rent_pkr;
  const parsed = parseFloat(listing.rentPKR || listing.rent_pkr || 10000);
  return isNaN(parsed) ? 10000 : parsed;
}

/**
 * Reliable Inline SVG Data URI Fallback Image
 * Shows an architectural drawing placeholder in warm ivory and olive tones.
 */
export const FALLBACK_IMAGE_DATA_URI =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F4EFEA"/>
          <stop offset="100%" stop-color="#E5DFD5"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#bg)"/>
      <g stroke="#1C3B2B" stroke-width="1.5" fill="none" opacity="0.35" transform="translate(340, 180)">
        <polygon points="60,10 110,50 10,50"/>
        <rect x="22" y="50" width="76" height="65"/>
        <rect x="48" y="75" width="24" height="40"/>
        <line x1="32" y1="62" x2="42" y2="62"/>
        <line x1="78" y1="62" x2="88" y2="62"/>
      </g>
      <text x="400" y="320" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="600" fill="#1C3B2B" text-anchor="middle" letter-spacing="1.5" opacity="0.6">ROOMRENT ACCOMMODATION</text>
    </svg>
  `.trim());

export const DEMO_LISTINGS = [
  {
    id: 'listing-001',
    city: 'peshawar',
    cityLabel: 'Peshawar',
    neighbourhood: 'University Town',
    universityNear: 'University of Peshawar & UET',
    distanceKm: 0.8,
    title: 'Sunlit Studio in University Town',
    description: 'Private studio with dedicated workstation, garden view, and solar inverter backup near campus.',
    propertyType: 'studio',
    typeLabel: 'Private Studio',
    rentPKR: 12000,
    rent_pkr: 12000,
    availability: 'available',
    availabilityLabel: 'Accepting Inquiries',
    furnishing: 'furnished',
    bathrooms: 'attached',
    bedrooms: 1,
    genderPref: 'any',
    lifestyle: ['quiet-hours', 'non-smoker'],
    imageUrl: 'images/listings/room-1.jpg',
    imageAlt: 'Bright study studio with sunlight and private desk in University Town, Peshawar',
    gallery: [
      { url: 'images/listings/room-1.jpg', alt: 'Main studio bedroom with study table' },
      { url: 'images/listings/study-1.jpg', alt: 'Quiet study desk with natural daylight' },
      { url: 'images/listings/bath-1.jpg', alt: 'Attached tiled bathroom' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'Fiber WiFi (30 Mbps)' },
      { icon: 'bi-sun', label: 'Solar UPS Backup' },
      { icon: 'bi-droplet', label: 'RO Filtered Water' },
      { icon: 'bi-shield-check', label: 'Gated Security' },
      { icon: 'bi-bicycle', label: 'Bike Parking' }
    ]
  },
  {
    id: 'listing-002',
    city: 'islamabad',
    cityLabel: 'Islamabad',
    neighbourhood: 'Sector H-12',
    universityNear: 'NUST Main Campus',
    distanceKm: 0.4,
    title: 'Campus View En-suite in Sector H-12',
    description: 'Modern en-suite directly opposite NUST Gate 2 with soundproof windows, study desk, and laundry.',
    propertyType: 'room',
    typeLabel: 'Private Room',
    rentPKR: 16000,
    rent_pkr: 16000,
    availability: 'available',
    availabilityLabel: 'Fall Semester Intake',
    furnishing: 'furnished',
    bathrooms: 'attached',
    bedrooms: 1,
    genderPref: 'any',
    lifestyle: ['quiet-hours', 'non-smoker'],
    imageUrl: 'images/listings/room-2.jpg',
    imageAlt: 'Modern bedroom with Margalla hills view in Sector H-12 Islamabad',
    gallery: [
      { url: 'images/listings/room-2.jpg', alt: 'Private room with ergonomic study desk' },
      { url: 'images/listings/study-5.jpg', alt: 'Dedicated study space with lamp' },
      { url: 'images/listings/bath-1.jpg', alt: 'Modern en-suite washroom' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'High-Speed Internet' },
      { icon: 'bi-snow', label: 'Inverter AC & Heating' },
      { icon: 'bi-lightning-charge', label: '24/7 Generator' },
      { icon: 'bi-cup-hot', label: 'Mess / Meal Option' },
      { icon: 'bi-door-closed', label: 'RFID Door Lock' }
    ]
  },
  {
    id: 'listing-003',
    city: 'lahore',
    cityLabel: 'Lahore',
    neighbourhood: 'Canal Road',
    universityNear: 'UET Lahore & Punjab University',
    distanceKm: 1.5,
    title: 'Shared Flat near UET Lahore',
    description: 'Quiet student flat along Canal Road with shared study lounge, kitchen, and high-speed research WiFi.',
    propertyType: 'apartment',
    typeLabel: 'Shared Flat',
    rentPKR: 8000,
    rent_pkr: 8000,
    availability: 'available',
    availabilityLabel: 'Shared Spot Open',
    furnishing: 'furnished',
    bathrooms: 'shared',
    bedrooms: 3,
    genderPref: 'male',
    lifestyle: ['non-smoker'],
    imageUrl: 'images/listings/room-3.jpg',
    imageAlt: 'Spacious shared flat living room and bedrooms on Canal Road Lahore',
    gallery: [
      { url: 'images/listings/room-3.jpg', alt: 'Comfortable twin bedroom' },
      { url: 'images/listings/living-1.jpg', alt: 'Shared study lounge' },
      { url: 'images/listings/kitchen-1.jpg', alt: 'Equipped communal kitchen' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'Unlimited WiFi' },
      { icon: 'bi-egg-fried', label: 'Equipped Kitchen' },
      { icon: 'bi-car-front', label: 'Secure Parking' },
      { icon: 'bi-water', label: '24/7 Hot Water' }
    ]
  },
  {
    id: 'listing-004',
    city: 'karachi',
    cityLabel: 'Karachi',
    neighbourhood: 'Gulshan-e-Iqbal',
    universityNear: 'University of Karachi & NED',
    distanceKm: 1.1,
    title: 'University Residency near KU',
    description: 'Well-ventilated student room with ceiling fan, study desk, and sweet water supply near KU gate.',
    propertyType: 'room',
    typeLabel: 'Private Room',
    rentPKR: 7000,
    rent_pkr: 7000,
    availability: 'available',
    availabilityLabel: 'Accepting Inquiries',
    furnishing: 'semi-furnished',
    bathrooms: 'shared',
    bedrooms: 2,
    genderPref: 'any',
    lifestyle: ['non-smoker'],
    imageUrl: 'images/listings/room-4.jpg',
    imageAlt: 'Airy student accommodation in Gulshan-e-Iqbal Karachi',
    gallery: [
      { url: 'images/listings/room-4.jpg', alt: 'Bedroom with ceiling fan and desk' },
      { url: 'images/listings/study-1.jpg', alt: 'Quiet reading and laptop desk' },
      { url: 'images/listings/bath-1.jpg', alt: 'Clean shared washroom' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'Shared WiFi' },
      { icon: 'bi-water', label: 'Sweet Water Line' },
      { icon: 'bi-shield-check', label: 'CCTV Security' },
      { icon: 'bi-fan', label: 'Air Cooler Facility' }
    ]
  },
  {
    id: 'listing-005',
    city: 'islamabad',
    cityLabel: 'Islamabad',
    neighbourhood: 'Sector H-8',
    universityNear: 'FAST-NUCES & Shifa College',
    distanceKm: 0.6,
    title: 'Quiet Study Room in Sector H-8',
    description: 'Tranquil room designed for medical and engineering students with common library and solar backup.',
    propertyType: 'room',
    typeLabel: 'Private Room',
    rentPKR: 14000,
    rent_pkr: 14000,
    availability: 'limited',
    availabilityLabel: 'Semester Intake',
    furnishing: 'furnished',
    bathrooms: 'attached',
    bedrooms: 1,
    genderPref: 'any',
    lifestyle: ['quiet-hours', 'non-smoker'],
    imageUrl: 'images/listings/room-8.jpg',
    imageAlt: 'Quiet study bedroom in Sector H-8 Islamabad',
    gallery: [
      { url: 'images/listings/room-8.jpg', alt: 'Quiet study bedroom with comfortable bed' },
      { url: 'images/listings/study-5.jpg', alt: 'Work desk with task lighting' },
      { url: 'images/listings/bath-1.jpg', alt: 'En-suite washroom with hot geyser' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'Fiber Internet (50 Mbps)' },
      { icon: 'bi-book', label: 'Common Study Room' },
      { icon: 'bi-sun', label: 'Solar Power Backup' },
      { icon: 'bi-droplet', label: 'Filtered Drinking Water' },
      { icon: 'bi-clock', label: 'Strict 10 PM Study Hours' }
    ]
  },
  {
    id: 'listing-006',
    city: 'lahore',
    cityLabel: 'Lahore',
    neighbourhood: 'Gulberg III',
    universityNear: 'LUMS & FCCU',
    distanceKm: 1.2,
    title: 'Courtyard Suite in Gulberg III',
    description: 'Colonial residence with attached bath, dual inverter AC, and peaceful study courtyard near LUMS.',
    propertyType: 'room',
    typeLabel: 'Private Room',
    rentPKR: 14500,
    rent_pkr: 14500,
    availability: 'available',
    availabilityLabel: 'Semester Intake',
    furnishing: 'furnished',
    bathrooms: 'attached',
    bedrooms: 1,
    genderPref: 'any',
    lifestyle: ['quiet-hours', 'non-smoker'],
    imageUrl: 'images/listings/room-3.jpg',
    imageAlt: 'Courtyard bedroom suite in Gulberg III Lahore',
    gallery: [
      { url: 'images/listings/room-3.jpg', alt: 'Courtyard suite bedroom' },
      { url: 'images/listings/study-5.jpg', alt: 'Spacious desk with garden view' },
      { url: 'images/listings/bath-1.jpg', alt: 'Modern bathroom with vanity' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'Fiber WiFi' },
      { icon: 'bi-snow', label: 'Dual Inverter AC' },
      { icon: 'bi-lightning-charge', label: 'Generator Backup' },
      { icon: 'bi-tree', label: 'Open Study Garden' },
      { icon: 'bi-shield-check', label: 'Security Guard' }
    ]
  },
  {
    id: 'listing-007',
    city: 'peshawar',
    cityLabel: 'Peshawar',
    neighbourhood: 'Hayatabad Phase 3',
    universityNear: 'KMU & IM Sciences',
    distanceKm: 0.9,
    title: 'Student Hall Room in Hayatabad',
    description: 'Executive student residency near KMU and IM Sciences with mess dining option and solar power.',
    propertyType: 'hostel',
    typeLabel: 'Student Hostel',
    rentPKR: 9000,
    rent_pkr: 9000,
    availability: 'available',
    availabilityLabel: 'Accepting Inquiries',
    furnishing: 'furnished',
    bathrooms: 'shared',
    bedrooms: 2,
    genderPref: 'any',
    lifestyle: ['quiet-hours', 'non-smoker'],
    imageUrl: 'images/listings/room-6.jpg',
    imageAlt: 'Student hall dormitory room with bunk beds in Hayatabad Peshawar',
    gallery: [
      { url: 'images/listings/room-6.jpg', alt: 'Student hall dormitory room with bunk beds' },
      { url: 'images/listings/study-6.jpg', alt: 'Student workstations and study lounge' },
      { url: 'images/listings/living-1.jpg', alt: 'Common dining and mess hall' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'High-Speed WiFi' },
      { icon: 'bi-sun', label: '24/7 Solar Electricity' },
      { icon: 'bi-cup-hot', label: 'Mess Meals Included' },
      { icon: 'bi-shield-check', label: '24/7 Wardens & Security' }
    ]
  },
  {
    id: 'listing-008',
    city: 'karachi',
    cityLabel: 'Karachi',
    neighbourhood: 'DHA Phase 5',
    universityNear: 'IBA City Campus & SZABIST',
    distanceKm: 2.0,
    title: 'Loft Studio in DHA Phase 5',
    description: 'Modern studio tailored for graduate students with private kitchenette, inverter AC, and dedicated fiber.',
    propertyType: 'studio',
    typeLabel: 'Studio Apartment',
    rentPKR: 22000,
    rent_pkr: 22000,
    availability: 'limited',
    availabilityLabel: 'Accepting Inquiries',
    furnishing: 'furnished',
    bathrooms: 'attached',
    bedrooms: 1,
    genderPref: 'any',
    lifestyle: ['non-smoker'],
    imageUrl: 'images/listings/room-13.jpg',
    imageAlt: 'Modern loft studio apartment in DHA Phase 5 Karachi',
    gallery: [
      { url: 'images/listings/room-13.jpg', alt: 'Studio living and dining area' },
      { url: 'images/listings/kitchen-1.jpg', alt: 'Equipped modern kitchenette' },
      { url: 'images/listings/study-5.jpg', alt: 'Study desk and workstation' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: '100 Mbps Dedicated Fiber' },
      { icon: 'bi-snow', label: 'Inverter AC' },
      { icon: 'bi-lightning-charge', label: '100% Standby Generator' },
      { icon: 'bi-car-front', label: 'Reserved Parking' }
    ]
  },
  {
    id: 'listing-009',
    city: 'lahore',
    cityLabel: 'Lahore',
    neighbourhood: 'Johar Town',
    universityNear: 'UCP & UMT',
    distanceKm: 0.7,
    title: 'Academic Quad Room in Johar Town',
    description: 'Affordable, clean room right behind UCP campus with attached bath, solar UPS, and bike parking.',
    propertyType: 'room',
    typeLabel: 'Private Room',
    rentPKR: 10500,
    rent_pkr: 10500,
    availability: 'available',
    availabilityLabel: 'Accepting Inquiries',
    furnishing: 'furnished',
    bathrooms: 'attached',
    bedrooms: 1,
    genderPref: 'any',
    lifestyle: ['quiet-hours', 'non-smoker'],
    imageUrl: 'images/listings/room-2.jpg',
    imageAlt: 'Student room near UCP in Johar Town Lahore',
    gallery: [
      { url: 'images/listings/room-2.jpg', alt: 'Private room with wardrobe and desk' },
      { url: 'images/listings/study-1.jpg', alt: 'Well-lit study table' },
      { url: 'images/listings/bath-1.jpg', alt: 'Attached clean bathroom' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'WiFi (30 Mbps)' },
      { icon: 'bi-sun', label: 'Solar UPS Backup' },
      { icon: 'bi-water', label: 'Hot Water Geyser' },
      { icon: 'bi-bicycle', label: 'Bike Parking' }
    ]
  },
  {
    id: 'listing-010',
    city: 'islamabad',
    cityLabel: 'Islamabad',
    neighbourhood: 'Sector G-11',
    universityNear: 'International Islamic University (IIUI)',
    distanceKm: 1.8,
    title: 'Triple Sharing Hostel in Sector G-11',
    description: 'Economical student hostel with 3 daily meals, laundry, fiber internet, and direct Metro Bus access.',
    propertyType: 'shared-room',
    typeLabel: 'Shared Room',
    rentPKR: 5500,
    rent_pkr: 5500,
    availability: 'available',
    availabilityLabel: 'Shared Spot Open',
    furnishing: 'furnished',
    bathrooms: 'shared',
    bedrooms: 3,
    genderPref: 'male',
    lifestyle: ['non-smoker'],
    imageUrl: 'images/listings/room-6.jpg',
    imageAlt: 'Triple sharing student hostel room with bunk beds in Sector G-11 Islamabad',
    gallery: [
      { url: 'images/listings/room-6.jpg', alt: 'Shared hostel room with bunk beds and lockers' },
      { url: 'images/listings/study-6.jpg', alt: 'Common study lounge' },
      { url: 'images/listings/living-1.jpg', alt: 'Common dining hall' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'Hostel WiFi' },
      { icon: 'bi-cup-hot', label: '3 Daily Meals' },
      { icon: 'bi-bus-front', label: 'Metro Bus Proximity' },
      { icon: 'bi-lightning', label: 'UPS Lighting Backup' }
    ]
  },
  {
    id: 'listing-011',
    city: 'peshawar',
    cityLabel: 'Peshawar',
    neighbourhood: 'Board Bazaar',
    universityNear: 'Agriculture University & Islamia College',
    distanceKm: 0.5,
    title: 'Budget Student Hostel in Board Bazaar',
    description: 'Budget student room adjacent to Islamia College and Agriculture University, 2 min to BRT station.',
    propertyType: 'hostel',
    typeLabel: 'Student Hostel',
    rentPKR: 6500,
    rent_pkr: 6500,
    availability: 'available',
    availabilityLabel: 'Accepting Inquiries',
    furnishing: 'semi-furnished',
    bathrooms: 'shared',
    bedrooms: 2,
    genderPref: 'male',
    lifestyle: ['non-smoker'],
    imageUrl: 'images/listings/room-6.jpg',
    imageAlt: 'Budget student accommodation near Islamia College Peshawar',
    gallery: [
      { url: 'images/listings/room-6.jpg', alt: 'Student hostel dormitory beds' },
      { url: 'images/listings/study-1.jpg', alt: 'Dedicated study desk with lamp' },
      { url: 'images/listings/living-1.jpg', alt: 'Common dining and tea area' }
    ],
    facilities: [
      { icon: 'bi-wifi', label: 'Free WiFi' },
      { icon: 'bi-bus-front', label: 'BRT Station (2 min)' },
      { icon: 'bi-shield-check', label: 'Secure Gate Access' },
      { icon: 'bi-water', label: 'Filtered Water' }
    ]
  }
];

export const CITY_FILTERS = [
  { value: 'all', slug: 'all', label: 'All Academic Hubs' },
  { value: 'peshawar', slug: 'peshawar', label: 'Peshawar' },
  { value: 'islamabad', slug: 'islamabad', label: 'Islamabad' },
  { value: 'lahore', slug: 'lahore', label: 'Lahore' },
  { value: 'karachi', slug: 'karachi', label: 'Karachi' }
];
