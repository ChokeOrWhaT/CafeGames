// 63 unique Would You Rather questions across 7 categories.
// Each option carries personality trait weights so the 10-round result
// reflects the player's playful cafe personality.

export const WYR_PERSONALITIES = {
  foodie: {
    title: 'The Foodie',
    emoji: '🍕',
    tagline: 'Your heart beats for good snacks, bold flavors, and never skipping dessert.',
    color: '#ff6b35',
  },
  dreamer: {
    title: 'The Dreamer',
    emoji: '✨',
    tagline: 'You live for magic, imagination, and possibilities way bigger than Monday mornings.',
    color: '#7c3aed',
  },
  riskTaker: {
    title: 'The Risk Taker',
    emoji: '🔥',
    tagline: 'Comfort zones? Never heard of them. You pick the wild story every single time.',
    color: '#e11d48',
  },
  social: {
    title: 'The Social Butterfly',
    emoji: '🦋',
    tagline: 'Friends, laughs, and unforgettable group moments are your favorite kind of fuel.',
    color: '#0ea5e9',
  },
  chill: {
    title: 'The Chill Philosopher',
    emoji: '☕',
    tagline: 'Cozy vibes, smart shortcuts, and zero unnecessary stress — you have life figured out.',
    color: '#059669',
  },
  chaos: {
    title: 'The Chaos Agent',
    emoji: '🤪',
    tagline: 'Unpredictable, hilarious, and always the reason the group chat is never boring.',
    color: '#d97706',
  },
};

export const WYR_QUESTIONS = [
  // --- FOOD AND DRINKS (9) ---
  {
    id: 'fd-1',
    category: 'Food & Drinks',
    a: { label: 'Unlimited Pizza', emoji: '🍕', bg: 'linear-gradient(135deg, #ff7b54, #ffb26b)', trait: 'foodie' },
    b: { label: 'Unlimited Burgers', emoji: '🍔', bg: 'linear-gradient(135deg, #d97706, #f59e0b)', trait: 'foodie' },
  },
  {
    id: 'fd-2',
    category: 'Food & Drinks',
    a: { label: 'Free Iced Coffee for Life', emoji: '🧋', bg: 'linear-gradient(135deg, #78350f, #b45309)', trait: 'chill' },
    b: { label: 'Free Fresh Pastries for Life', emoji: '🥐', bg: 'linear-gradient(135deg, #eab308, #fde047)', trait: 'foodie' },
  },
  {
    id: 'fd-3',
    category: 'Food & Drinks',
    a: { label: 'Eat Only Spicy Food Forever', emoji: '🌶️', bg: 'linear-gradient(135deg, #dc2626, #f97316)', trait: 'riskTaker' },
    b: { label: 'Eat Only Sweet Food Forever', emoji: '🍰', bg: 'linear-gradient(135deg, #ec4899, #f472b6)', trait: 'dreamer' },
  },
  {
    id: 'fd-4',
    category: 'Food & Drinks',
    a: { label: 'Never Eat Chocolate Again', emoji: '🍫', bg: 'linear-gradient(135deg, #451a03, #78350f)', trait: 'chill' },
    b: { label: 'Never Eat Cheese Again', emoji: '🧀', bg: 'linear-gradient(135deg, #f59e0b, #fcd34d)', trait: 'riskTaker' },
  },
  {
    id: 'fd-5',
    category: 'Food & Drinks',
    a: { label: 'Drink Cold Soup Every Morning', emoji: '🥣', bg: 'linear-gradient(135deg, #0d9488, #2dd4bf)', trait: 'chaos' },
    b: { label: 'Eat Burnt Toast Every Morning', emoji: '🍞', bg: 'linear-gradient(135deg, #57534e, #78716c)', trait: 'chill' },
  },
  {
    id: 'fd-6',
    category: 'Food & Drinks',
    a: { label: 'Personal Michelin Chef', emoji: '👨‍🍳', bg: 'linear-gradient(135deg, #1d4ed8, #60a5fa)', trait: 'foodie' },
    b: { label: 'Every Restaurant Is Free for You', emoji: '🍽️', bg: 'linear-gradient(135deg, #059669, #34d399)', trait: 'social' },
  },
  {
    id: 'fd-7',
    category: 'Food & Drinks',
    a: { label: 'Tacos Every Tuesday Forever', emoji: '🌮', bg: 'linear-gradient(135deg, #ea580c, #fb923c)', trait: 'social' },
    b: { label: 'Sushi Every Friday Forever', emoji: '🍣', bg: 'linear-gradient(135deg, #e11d48, #fb7185)', trait: 'foodie' },
  },
  {
    id: 'fd-8',
    category: 'Food & Drinks',
    a: { label: 'Drink Only Water for a Year', emoji: '💧', bg: 'linear-gradient(135deg, #0284c7, #38bdf8)', trait: 'chill' },
    b: { label: 'Never Have Ice in Drinks Again', emoji: '🧊', bg: 'linear-gradient(135deg, #6366f1, #a5b4fc)', trait: 'riskTaker' },
  },
  {
    id: 'fd-9',
    category: 'Food & Drinks',
    a: { label: 'Pineapple on Every Pizza', emoji: '🍍', bg: 'linear-gradient(135deg, #ca8a04, #facc15)', trait: 'chaos' },
    b: { label: 'Ketchup on Every Steak', emoji: '🍅', bg: 'linear-gradient(135deg, #b91c1c, #ef4444)', trait: 'chaos' },
  },

  // --- FRIENDSHIP (9) ---
  {
    id: 'fr-1',
    category: 'Friendship',
    a: { label: 'One Ride-or-Die Best Friend', emoji: '🤝', bg: 'linear-gradient(135deg, #2563eb, #60a5fa)', trait: 'chill' },
    b: { label: '20 Fun Casual Friends', emoji: '🥳', bg: 'linear-gradient(135deg, #db2777, #f472b6)', trait: 'social' },
  },
  {
    id: 'fr-2',
    category: 'Friendship',
    a: { label: 'Friend Who Always Pays', emoji: '💳', bg: 'linear-gradient(135deg, #059669, #10b981)', trait: 'foodie' },
    b: { label: 'Friend Who Always Makes You Laugh', emoji: '😂', bg: 'linear-gradient(135deg, #f59e0b, #fbbf24)', trait: 'social' },
  },
  {
    id: 'fr-3',
    category: 'Friendship',
    a: { label: 'Live Next Door to Your Bestie', emoji: '🏡', bg: 'linear-gradient(135deg, #0ea5e9, #38bdf8)', trait: 'social' },
    b: { label: 'Travel the World With Your Bestie', emoji: '✈️', bg: 'linear-gradient(135deg, #7c3aed, #a78bfa)', trait: 'dreamer' },
  },
  {
    id: 'fr-4',
    category: 'Friendship',
    a: { label: 'Be the Group Planner Forever', emoji: '📋', bg: 'linear-gradient(135deg, #4f46e5, #818cf8)', trait: 'chill' },
    b: { label: 'Never Know Where You Are Going', emoji: '🗺️', bg: 'linear-gradient(135deg, #e11d48, #fb7185)', trait: 'riskTaker' },
  },
  {
    id: 'fr-5',
    category: 'Friendship',
    a: { label: 'Share Your Phone Password With Bestie', emoji: '📱', bg: 'linear-gradient(135deg, #334155, #64748b)', trait: 'riskTaker' },
    b: { label: 'Let Bestie Pick Your Haircut', emoji: '💇', bg: 'linear-gradient(135deg, #9333ea, #c084fc)', trait: 'chaos' },
  },
  {
    id: 'fr-6',
    category: 'Friendship',
    a: { label: 'Friend Always 30 Mins Late', emoji: '⏰', bg: 'linear-gradient(135deg, #ea580c, #fb923c)', trait: 'chill' },
    b: { label: 'Friend Always 30 Mins Early', emoji: '⚡', bg: 'linear-gradient(135deg, #0284c7, #38bdf8)', trait: 'social' },
  },
  {
    id: 'fr-7',
    category: 'Friendship',
    a: { label: 'Win \$10K With Your Squad', emoji: '🎉', bg: 'linear-gradient(135deg, #16a34a, #4ade80)', trait: 'social' },
    b: { label: 'Win \$5K Just for Yourself', emoji: '💰', bg: 'linear-gradient(135deg, #ca8a04, #facc15)', trait: 'riskTaker' },
  },
  {
    id: 'fr-8',
    category: 'Friendship',
    a: { label: 'Read Every Group Chat Message', emoji: '💬', bg: 'linear-gradient(135deg, #2563eb, #3b82f6)', trait: 'social' },
    b: { label: 'Mute Every Group Chat Forever', emoji: '🔕', bg: 'linear-gradient(135deg, #475569, #94a3b8)', trait: 'chill' },
  },
  {
    id: 'fr-9',
    category: 'Friendship',
    a: { label: 'Karaoke Night With Friends', emoji: '🎤', bg: 'linear-gradient(135deg, #be185d, #f43f5e)', trait: 'chaos' },
    b: { label: 'Board Game Marathon With Friends', emoji: '🎲', bg: 'linear-gradient(135deg, #0f766e, #14b8a6)', trait: 'chill' },
  },

  // --- RELATIONSHIPS (9) ---
  {
    id: 'rl-1',
    category: 'Relationships',
    a: { label: 'Cute Handwritten Love Notes', emoji: '💌', bg: 'linear-gradient(135deg, #e11d48, #fda4af)', trait: 'dreamer' },
    b: { label: 'Surprise Late-Night Food Runs', emoji: '🍟', bg: 'linear-gradient(135deg, #ea580c, #fdba74)', trait: 'foodie' },
  },
  {
    id: 'rl-2',
    category: 'Relationships',
    a: { label: 'Date Night at a Cozy Cafe', emoji: '☕', bg: 'linear-gradient(135deg, #78350f, #d97706)', trait: 'chill' },
    b: { label: 'Date Night at an Amusement Park', emoji: '🎡', bg: 'linear-gradient(135deg, #7c3aed, #c084fc)', trait: 'riskTaker' },
  },
  {
    id: 'rl-3',
    category: 'Relationships',
    a: { label: 'Partner Who Cooks Amazing Food', emoji: '🍝', bg: 'linear-gradient(135deg, #dc2626, #f87171)', trait: 'foodie' },
    b: { label: 'Partner Who Gives Great Massages', emoji: '💆', bg: 'linear-gradient(135deg, #0d9488, #5eead4)', trait: 'chill' },
  },
  {
    id: 'rl-4',
    category: 'Relationships',
    a: { label: 'Meet Their Parents on First Date', emoji: '😬', bg: 'linear-gradient(135deg, #b91c1c, #f87171)', trait: 'riskTaker' },
    b: { label: 'Forget Your Date’s Name Mid-Dinner', emoji: '🫣', bg: 'linear-gradient(135deg, #d97706, #fbbf24)', trait: 'chaos' },
  },
  {
    id: 'rl-5',
    category: 'Relationships',
    a: { label: 'Match Outfits Every Weekend', emoji: '👕', bg: 'linear-gradient(135deg, #2563eb, #93c5fd)', trait: 'social' },
    b: { label: 'Never Agree on What Movie to Watch', emoji: '🎬', bg: 'linear-gradient(135deg, #475569, #94a3b8)', trait: 'chaos' },
  },
  {
    id: 'rl-6',
    category: 'Relationships',
    a: { label: 'Fall in Love at First Sight', emoji: '💘', bg: 'linear-gradient(135deg, #db2777, #f472b6)', trait: 'dreamer' },
    b: { label: 'Best Friends to Lovers', emoji: '🫶', bg: 'linear-gradient(135deg, #059669, #6ee7b7)', trait: 'chill' },
  },
  {
    id: 'rl-7',
    category: 'Relationships',
    a: { label: 'Always Be the Little Spoon', emoji: '🥄', bg: 'linear-gradient(135deg, #6366f1, #a5b4fc)', trait: 'chill' },
    b: { label: 'Always Be the Big Spoon', emoji: '🐻', bg: 'linear-gradient(135deg, #9a3412, #ea580c)', trait: 'social' },
  },
  {
    id: 'rl-8',
    category: 'Relationships',
    a: { label: 'Surprise Destination Trip', emoji: '🧳', bg: 'linear-gradient(135deg, #0284c7, #38bdf8)', trait: 'riskTaker' },
    b: { label: 'Plan Every Detail Together', emoji: '🗓️', bg: 'linear-gradient(135deg, #4f46e5, #818cf8)', trait: 'chill' },
  },
  {
    id: 'rl-9',
    category: 'Relationships',
    a: { label: 'Adopt 3 Puppies Together', emoji: '🐶', bg: 'linear-gradient(135deg, #d97706, #fcd34d)', trait: 'social' },
    b: { label: 'Adopt 3 Cats Together', emoji: '🐱', bg: 'linear-gradient(135deg, #7c3aed, #d8b4fe)', trait: 'dreamer' },
  },

  // --- FUNNY SITUATIONS (9) ---
  {
    id: 'fn-1',
    category: 'Funny Situations',
    a: { label: 'Sneeze Glitter Every Time', emoji: '✨', bg: 'linear-gradient(135deg, #ec4899, #f9a8d4)', trait: 'chaos' },
    b: { label: 'Burp Confetti Every Time', emoji: '🎊', bg: 'linear-gradient(135deg, #8b5cf6, #c4b5fd)', trait: 'chaos' },
  },
  {
    id: 'fn-2',
    category: 'Funny Situations',
    a: { label: 'Walk Everywhere in Flip-Flops', emoji: '🩴', bg: 'linear-gradient(135deg, #0ea5e9, #7dd3fc)', trait: 'chill' },
    b: { label: 'Wear a Tuxedo to Every Cafe', emoji: '🤵', bg: 'linear-gradient(135deg, #1e293b, #475569)', trait: 'chaos' },
  },
  {
    id: 'fn-3',
    category: 'Funny Situations',
    a: { label: 'Narrate Your Life Out Loud', emoji: '🎙️', bg: 'linear-gradient(135deg, #e11d48, #fb7185)', trait: 'chaos' },
    b: { label: 'Background Music Follows You', emoji: '🎵', bg: 'linear-gradient(135deg, #4f46e5, #818cf8)', trait: 'dreamer' },
  },
  {
    id: 'fn-4',
    category: 'Funny Situations',
    a: { label: 'Autocorrect Ruining Every Text', emoji: '🤖', bg: 'linear-gradient(135deg, #0284c7, #38bdf8)', trait: 'chaos' },
    b: { label: 'Only Reply Using GIFs Forever', emoji: '🎞️', bg: 'linear-gradient(135deg, #9333ea, #c084fc)', trait: 'social' },
  },
  {
    id: 'fn-5',
    category: 'Funny Situations',
    a: { label: 'Wave Back at Someone Not Waving at You', emoji: '👋', bg: 'linear-gradient(135deg, #f59e0b, #fde047)', trait: 'social' },
    b: { label: 'Say "You Too" When Waiter Says Enjoy', emoji: '🍽️', bg: 'linear-gradient(135deg, #ea580c, #fdba74)', trait: 'foodie' },
  },
  {
    id: 'fn-6',
    category: 'Funny Situations',
    a: { label: 'Fight 1 Horse-Sized Duck', emoji: '🦆', bg: 'linear-gradient(135deg, #059669, #34d399)', trait: 'riskTaker' },
    b: { label: 'Fight 100 Duck-Sized Horses', emoji: '🐎', bg: 'linear-gradient(135deg, #b45309, #f59e0b)', trait: 'chaos' },
  },
  {
    id: 'fn-7',
    category: 'Funny Situations',
    a: { label: 'Always Have Wet Socks', emoji: '🧦', bg: 'linear-gradient(135deg, #0369a1, #38bdf8)', trait: 'riskTaker' },
    b: { label: 'Always Have an Itchy Tag', emoji: '🏷️', bg: 'linear-gradient(135deg, #dc2626, #f87171)', trait: 'chill' },
  },
  {
    id: 'fn-8',
    category: 'Funny Situations',
    a: { label: 'Laugh at Every Serious Moment', emoji: '🤭', bg: 'linear-gradient(135deg, #db2777, #f472b6)', trait: 'chaos' },
    b: { label: 'Cry at Every Funny Commercial', emoji: '🥹', bg: 'linear-gradient(135deg, #6366f1, #a5b4fc)', trait: 'dreamer' },
  },
  {
    id: 'fn-9',
    category: 'Funny Situations',
    a: { label: 'Speak Only in Rhymes for a Day', emoji: '📜', bg: 'linear-gradient(135deg, #7c3aed, #a78bfa)', trait: 'dreamer' },
    b: { label: 'Whisper Everything for a Day', emoji: '🤫', bg: 'linear-gradient(135deg, #0f766e, #2dd4bf)', trait: 'chill' },
  },

  // --- SUPERPOWERS (9) ---
  {
    id: 'sp-1',
    category: 'Superpowers',
    a: { label: 'Fly Anywhere at 100 mph', emoji: '🦸', bg: 'linear-gradient(135deg, #0284c7, #38bdf8)', trait: 'dreamer' },
    b: { label: 'Teleport Anywhere Instantly', emoji: '🌀', bg: 'linear-gradient(135deg, #7c3aed, #c084fc)', trait: 'riskTaker' },
  },
  {
    id: 'sp-2',
    category: 'Superpowers',
    a: { label: 'Read Everyone’s Mind', emoji: '🧠', bg: 'linear-gradient(135deg, #db2777, #f472b6)', trait: 'riskTaker' },
    b: { label: 'Turn Invisible Whenever You Want', emoji: '👻', bg: 'linear-gradient(135deg, #334155, #64748b)', trait: 'chill' },
  },
  {
    id: 'sp-3',
    category: 'Superpowers',
    a: { label: 'Pause Time for 1 Hour Daily', emoji: '⏸️', bg: 'linear-gradient(135deg, #4f46e5, #818cf8)', trait: 'chill' },
    b: { label: 'Rewind Time by 5 Minutes', emoji: '⏪', bg: 'linear-gradient(135deg, #e11d48, #fb7185)', trait: 'riskTaker' },
  },
  {
    id: 'sp-4',
    category: 'Superpowers',
    a: { label: 'Talk to All Animals', emoji: '🦜', bg: 'linear-gradient(135deg, #16a34a, #4ade80)', trait: 'dreamer' },
    b: { label: 'Speak Every Human Language', emoji: '🌍', bg: 'linear-gradient(135deg, #0ea5e9, #38bdf8)', trait: 'social' },
  },
  {
    id: 'sp-5',
    category: 'Superpowers',
    a: { label: 'Never Need Sleep Again', emoji: '🌙', bg: 'linear-gradient(135deg, #1e1b4b, #4338ca)', trait: 'riskTaker' },
    b: { label: 'Fall Asleep in 5 Seconds Anywhere', emoji: '😴', bg: 'linear-gradient(135deg, #0d9488, #5eead4)', trait: 'chill' },
  },
  {
    id: 'sp-6',
    category: 'Superpowers',
    a: { label: 'Summon Any Snack Out of Thin Air', emoji: '🥨', bg: 'linear-gradient(135deg, #ea580c, #fb923c)', trait: 'foodie' },
    b: { label: 'Never Gain Weight From Any Food', emoji: '🍩', bg: 'linear-gradient(135deg, #ec4899, #f472b6)', trait: 'foodie' },
  },
  {
    id: 'sp-7',
    category: 'Superpowers',
    a: { label: 'Super Strength', emoji: '💪', bg: 'linear-gradient(135deg, #dc2626, #f87171)', trait: 'riskTaker' },
    b: { label: 'Super Speed', emoji: '⚡', bg: 'linear-gradient(135deg, #eab308, #fde047)', trait: 'chaos' },
  },
  {
    id: 'sp-8',
    category: 'Superpowers',
    a: { label: 'See 10 Years Into the Future', emoji: '🔮', bg: 'linear-gradient(135deg, #7c3aed, #a78bfa)', trait: 'dreamer' },
    b: { label: 'Visit Any Moment in History', emoji: '⏳', bg: 'linear-gradient(135deg, #b45309, #f59e0b)', trait: 'dreamer' },
  },
  {
    id: 'sp-9',
    category: 'Superpowers',
    a: { label: 'Perfect Photographic Memory', emoji: '📸', bg: 'linear-gradient(135deg, #2563eb, #60a5fa)', trait: 'chill' },
    b: { label: 'Master Any Skill in 10 Minutes', emoji: '🎸', bg: 'linear-gradient(135deg, #059669, #34d399)', trait: 'dreamer' },
  },

  // --- LIFESTYLE (9) ---
  {
    id: 'lf-1',
    category: 'Lifestyle',
    a: { label: 'Live in a Cozy Mountain Cabin', emoji: '🏔️', bg: 'linear-gradient(135deg, #0f766e, #14b8a6)', trait: 'chill' },
    b: { label: 'Live in a Penthouse in Tokyo', emoji: '🌆', bg: 'linear-gradient(135deg, #4f46e5, #818cf8)', trait: 'riskTaker' },
  },
  {
    id: 'lf-2',
    category: 'Lifestyle',
    a: { label: '4-Day Work Week Forever', emoji: '🗓️', bg: 'linear-gradient(135deg, #16a34a, #4ade80)', trait: 'chill' },
    b: { label: 'Work From Anywhere in the World', emoji: '🏝️', bg: 'linear-gradient(135deg, #0284c7, #38bdf8)', trait: 'dreamer' },
  },
  {
    id: 'lf-3',
    category: 'Lifestyle',
    a: { label: 'No Social Media for 1 Year', emoji: '📵', bg: 'linear-gradient(135deg, #334155, #64748b)', trait: 'chill' },
    b: { label: 'No Streaming/TV for 1 Year', emoji: '📺', bg: 'linear-gradient(135deg, #be185d, #f43f5e)', trait: 'social' },
  },
  {
    id: 'lf-4',
    category: 'Lifestyle',
    a: { label: 'Always Have 100% Phone Battery', emoji: '🔋', bg: 'linear-gradient(135deg, #16a34a, #22c55e)', trait: 'chill' },
    b: { label: 'Always Have Ultra-Fast Wi-Fi', emoji: '📶', bg: 'linear-gradient(135deg, #2563eb, #60a5fa)', trait: 'social' },
  },
  {
    id: 'lf-5',
    category: 'Lifestyle',
    a: { label: 'Wake Up at 5 AM Energized', emoji: '🌅', bg: 'linear-gradient(135deg, #ea580c, #fbbf24)', trait: 'dreamer' },
    b: { label: 'Stay Up Till 3 AM Without Tiredness', emoji: '🌃', bg: 'linear-gradient(135deg, #312e81, #6366f1)', trait: 'chaos' },
  },
  {
    id: 'lf-6',
    category: 'Lifestyle',
    a: { label: 'Never Sit in Traffic Again', emoji: '🚗', bg: 'linear-gradient(135deg, #0284c7, #38bdf8)', trait: 'chill' },
    b: { label: 'Never Wait in Any Line Again', emoji: '🎟️', bg: 'linear-gradient(135deg, #d97706, #fbbf24)', trait: 'foodie' },
  },
  {
    id: 'lf-7',
    category: 'Lifestyle',
    a: { label: 'Own a Cute Neighborhood Cafe', emoji: '🥐', bg: 'linear-gradient(135deg, #78350f, #b45309)', trait: 'foodie' },
    b: { label: 'Own a Retro Arcade Lounge', emoji: '🕹️', bg: 'linear-gradient(135deg, #7c3aed, #a78bfa)', trait: 'social' },
  },
  {
    id: 'lf-8',
    category: 'Lifestyle',
    a: { label: 'Always Have Perfect Weather', emoji: '☀️', bg: 'linear-gradient(135deg, #eab308, #fde047)', trait: 'dreamer' },
    b: { label: 'Always Have Cozy Rainy Weekends', emoji: '🌧️', bg: 'linear-gradient(135deg, #475569, #94a3b8)', trait: 'chill' },
  },
  {
    id: 'lf-9',
    category: 'Lifestyle',
    a: { label: 'Win \$1 Million Right Now', emoji: '💵', bg: 'linear-gradient(135deg, #15803d, #22c55e)', trait: 'riskTaker' },
    b: { label: '50% Chance at \$10 Million', emoji: '🎰', bg: 'linear-gradient(135deg, #b91c1c, #ef4444)', trait: 'riskTaker' },
  },

  // --- COLLEGE LIFE (9) ---
  {
    id: 'cl-1',
    category: 'College Life',
    a: { label: '8 AM Class With Favorite Professor', emoji: '🌅', bg: 'linear-gradient(135deg, #f59e0b, #fcd34d)', trait: 'chill' },
    b: { label: '8 PM Class With Free Pizza', emoji: '🍕', bg: 'linear-gradient(135deg, #ea580c, #fb923c)', trait: 'foodie' },
  },
  {
    id: 'cl-2',
    category: 'College Life',
    a: { label: 'Solo 20-Page Essay', emoji: '📝', bg: 'linear-gradient(135deg, #334155, #64748b)', trait: 'chill' },
    b: { label: 'Group Project With Randoms', emoji: '👥', bg: 'linear-gradient(135deg, #e11d48, #fb7185)', trait: 'riskTaker' },
  },
  {
    id: 'cl-3',
    category: 'College Life',
    a: { label: 'Pass Every Exam Without Studying', emoji: '🎓', bg: 'linear-gradient(135deg, #2563eb, #60a5fa)', trait: 'dreamer' },
    b: { label: 'Free Campus Dining Forever', emoji: '🍱', bg: 'linear-gradient(135deg, #059669, #34d399)', trait: 'foodie' },
  },
  {
    id: 'cl-4',
    category: 'College Life',
    a: { label: 'Pull an All-Nighter Before Deadline', emoji: '☕', bg: 'linear-gradient(135deg, #78350f, #b45309)', trait: 'chaos' },
    b: { label: 'Finish Everything 2 Weeks Early', emoji: '✅', bg: 'linear-gradient(135deg, #0d9488, #2dd4bf)', trait: 'chill' },
  },
  {
    id: 'cl-5',
    category: 'College Life',
    a: { label: 'Roommate Who Plays Guitar at 1 AM', emoji: '🎸', bg: 'linear-gradient(135deg, #7c3aed, #a78bfa)', trait: 'chaos' },
    b: { label: 'Roommate Who Never Washes Dishes', emoji: '🍽️', bg: 'linear-gradient(135deg, #dc2626, #f87171)', trait: 'riskTaker' },
  },
  {
    id: 'cl-6',
    category: 'College Life',
    a: { label: 'Forget Calculator on Math Final', emoji: '🧮', bg: 'linear-gradient(135deg, #b91c1c, #ef4444)', trait: 'riskTaker' },
    b: { label: 'Laptop Dies at 2% During Submission', emoji: '💻', bg: 'linear-gradient(135deg, #d97706, #fbbf24)', trait: 'chaos' },
  },
  {
    id: 'cl-7',
    category: 'College Life',
    a: { label: 'Host Every Dorm Party', emoji: '🪩', bg: 'linear-gradient(135deg, #db2777, #f472b6)', trait: 'social' },
    b: { label: 'Quiet Corner Library Regular', emoji: '📚', bg: 'linear-gradient(135deg, #0f766e, #14b8a6)', trait: 'chill' },
  },
  {
    id: 'cl-8',
    category: 'College Life',
    a: { label: 'Zero Homework, Hard Exams', emoji: '📄', bg: 'linear-gradient(135deg, #4f46e5, #818cf8)', trait: 'riskTaker' },
    b: { label: 'Weekly Homework, No Exams', emoji: '📓', bg: 'linear-gradient(135deg, #16a34a, #4ade80)', trait: 'chill' },
  },
  {
    id: 'cl-9',
    category: 'College Life',
    a: { label: 'Study Abroad for a Full Year', emoji: '🌍', bg: 'linear-gradient(135deg, #0284c7, #38bdf8)', trait: 'dreamer' },
    b: { label: 'Graduate a Full Year Early', emoji: '🚀', bg: 'linear-gradient(135deg, #9333ea, #c084fc)', trait: 'riskTaker' },
  },
];
