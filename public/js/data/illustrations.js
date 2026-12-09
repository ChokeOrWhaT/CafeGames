// Crisp custom SVG illustrations (zero Unicode emojis) for CafeGames UI & Would You Rather cards.

const SVG_BASE = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" fill="none"';

export const ILLUSTRATIONS = {
  pizza: `<svg ${SVG_BASE}>
    <path d="M40 10 L70 64 Q40 74 10 64 Z" fill="#FBBF24" stroke="#92400E" stroke-width="3" stroke-linejoin="round"/>
    <path d="M10 64 Q40 74 70 64 L66 56 Q40 65 14 56 Z" fill="#D97706"/>
    <circle cx="40" cy="34" r="5" fill="#DC2626"/>
    <circle cx="30" cy="50" r="5" fill="#DC2626"/>
    <circle cx="50" cy="48" r="5" fill="#DC2626"/>
    <circle cx="40" cy="56" r="3.5" fill="#16A34A"/>
  </svg>`,
  burger: `<svg ${SVG_BASE}>
    <path d="M14 36 C14 20 66 20 66 36 Z" fill="#F59E0B" stroke="#78350F" stroke-width="3"/>
    <rect x="12" y="36" width="56" height="7" rx="3.5" fill="#22C55E"/>
    <rect x="14" y="43" width="52" height="9" rx="4" fill="#78350F"/>
    <path d="M16 43 L28 50 L40 43 L52 50 L64 43" fill="#FACC15"/>
    <path d="M14 52 H66 V58 C66 64 14 64 14 58 Z" fill="#D97706" stroke="#78350F" stroke-width="3"/>
    <circle cx="30" cy="28" r="2" fill="#FEF3C7"/><circle cx="42" cy="25" r="2" fill="#FEF3C7"/><circle cx="52" cy="29" r="2" fill="#FEF3C7"/>
  </svg>`,
  coffee: `<svg ${SVG_BASE}>
    <path d="M22 26 H58 L53 66 H27 Z" fill="#78350F" stroke="#451A03" stroke-width="3" stroke-linejoin="round"/>
    <path d="M25 38 H55 L53 56 H27 Z" fill="#D97706" opacity="0.6"/>
    <rect x="19" y="20" width="42" height="7" rx="3.5" fill="#FDE68A" stroke="#451A03" stroke-width="2.5"/>
    <path d="M44 20 L50 8" stroke="#F8FAFC" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  pastry: `<svg ${SVG_BASE}>
    <path d="M12 48 C18 26 62 26 68 48 C62 60 18 60 12 48 Z" fill="#F59E0B" stroke="#92400E" stroke-width="3"/>
    <path d="M26 33 Q30 46 28 55 M40 30 Q40 45 40 57 M54 33 Q50 46 52 55" stroke="#92400E" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,
  spicy: `<svg ${SVG_BASE}>
    <path d="M54 18 C58 34 48 60 22 62 C32 50 38 36 42 20 Z" fill="#EF4444" stroke="#991B1B" stroke-width="3" stroke-linejoin="round"/>
    <path d="M48 18 C50 12 56 10 60 12" stroke="#16A34A" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  cake: `<svg ${SVG_BASE}>
    <path d="M16 38 H64 V64 H16 Z" fill="#F472B6" stroke="#831843" stroke-width="3" stroke-linejoin="round"/>
    <path d="M16 38 Q24 46 32 38 Q40 46 48 38 Q56 46 64 38 V30 H16 Z" fill="#FFF1F2" stroke="#831843" stroke-width="3"/>
    <circle cx="40" cy="22" r="6" fill="#E11D48"/>
    <path d="M40 16 Q44 10 48 12" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,
  heart: `<svg ${SVG_BASE}>
    <path d="M40 66 C40 66 14 48 14 29 C14 19 22 13 30 13 C35 13 38 16 40 20 C42 16 45 13 50 13 C58 13 66 19 66 29 C66 48 40 66 40 66 Z" fill="#F43F5E" stroke="#9F1239" stroke-width="3"/>
    <path d="M24 26 C24 22 27 20 30 20" stroke="#FFE4E6" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  friends: `<svg ${SVG_BASE}>
    <circle cx="29" cy="28" r="10" fill="#FDE68A" stroke="#1E293B" stroke-width="3"/>
    <circle cx="51" cy="28" r="10" fill="#BAE6FD" stroke="#1E293B" stroke-width="3"/>
    <path d="M14 60 C14 46 44 46 44 60" fill="#38BDF8" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>
    <path d="M36 60 C36 46 66 46 66 60" fill="#FB7185" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  lightning: `<svg ${SVG_BASE}>
    <path d="M45 10 L18 44 H38 L33 70 L62 34 H42 Z" fill="#FACC15" stroke="#854D0E" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,
  sparkles: `<svg ${SVG_BASE}>
    <path d="M40 12 L46 32 L66 38 L46 44 L40 64 L34 44 L14 38 L34 32 Z" fill="#FDE047" stroke="#854D0E" stroke-width="3" stroke-linejoin="round"/>
    <path d="M60 14 L62 20 L68 22 L62 24 L60 30 L58 24 L52 22 L58 20 Z" fill="#FFFFFF"/>
  </svg>`,
  globe: `<svg ${SVG_BASE}>
    <circle cx="40" cy="40" r="26" fill="#38BDF8" stroke="#0369A1" stroke-width="3"/>
    <ellipse cx="40" cy="40" rx="12" ry="26" stroke="#FFFFFF" stroke-width="2.5"/>
    <path d="M15 32 H65 M15 48 H65" stroke="#FFFFFF" stroke-width="2.5"/>
  </svg>`,
  trophy: `<svg ${SVG_BASE}>
    <path d="M24 16 H56 V34 C56 44 49 52 40 52 C31 52 24 44 24 34 Z" fill="#FBBF24" stroke="#92400E" stroke-width="3"/>
    <path d="M24 22 H14 C14 34 20 38 24 38 M56 22 H66 C66 34 60 38 56 38" stroke="#92400E" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 52 V62 M28 64 H52" stroke="#92400E" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  book: `<svg ${SVG_BASE}>
    <path d="M16 18 H40 V62 H16 C13 62 12 60 12 56 V22 C12 19 14 18 16 18 Z" fill="#60A5FA" stroke="#1E3A8A" stroke-width="3"/>
    <path d="M64 18 H40 V62 H64 C67 62 68 60 68 56 V22 C68 19 66 18 64 18 Z" fill="#93C5FD" stroke="#1E3A8A" stroke-width="3"/>
  </svg>`,
  music: `<svg ${SVG_BASE}>
    <path d="M30 56 V22 L60 16 V50" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="24" cy="56" r="8" fill="#F472B6" stroke="#FFFFFF" stroke-width="3"/>
    <circle cx="54" cy="50" r="8" fill="#F472B6" stroke="#FFFFFF" stroke-width="3"/>
  </svg>`,
  clock: `<svg ${SVG_BASE}>
    <circle cx="40" cy="40" r="25" fill="#FFFBEB" stroke="#1E293B" stroke-width="3.5"/>
    <path d="M40 24 V40 L52 46" stroke="#EF4444" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  money: `<svg ${SVG_BASE}>
    <rect x="12" y="22" width="56" height="36" rx="6" fill="#22C55E" stroke="#14532D" stroke-width="3"/>
    <circle cx="40" cy="40" r="10" fill="#86EFAC" stroke="#14532D" stroke-width="2.5"/>
    <path d="M40 34 V46 M36 37 H43 M37 43 H44" stroke="#14532D" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,
  home: `<svg ${SVG_BASE}>
    <path d="M14 40 L40 16 L66 40" stroke="#78350F" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M22 36 V64 H58 V36" fill="#FDE68A" stroke="#78350F" stroke-width="3" stroke-linejoin="round"/>
    <rect x="34" y="46" width="12" height="18" fill="#D97706" stroke="#78350F" stroke-width="2.5"/>
  </svg>`,
  star: `<svg ${SVG_BASE}>
    <path d="M40 12 L48 30 L68 32 L53 45 L57 65 L40 55 L23 65 L27 45 L12 32 L32 30 Z" fill="#FACC15" stroke="#92400E" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,
  flame: `<svg ${SVG_BASE}>
    <path d="M42 12 C56 26 62 40 56 54 C52 63 44 68 38 68 C26 68 20 58 22 46 C24 34 32 28 36 18 C38 24 42 26 42 12 Z" fill="#F97316" stroke="#9A3412" stroke-width="3" stroke-linejoin="round"/>
    <path d="M40 40 C46 46 47 54 42 60 C38 63 32 60 32 53 C32 47 36 44 40 40 Z" fill="#FDE047"/>
  </svg>`,
  gamepad: `<svg ${SVG_BASE}>
    <rect x="12" y="26" width="56" height="30" rx="14" fill="#6366F1" stroke="#312E81" stroke-width="3"/>
    <path d="M26 35 V47 M20 41 H32" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="52" cy="37" r="3" fill="#FACC15"/><circle cx="58" cy="43" r="3" fill="#4ADE80"/>
  </svg>`,
};

export function getIllustration(key) {
  return ILLUSTRATIONS[key] || ILLUSTRATIONS.star;
}
