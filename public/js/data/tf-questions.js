// 35 verified, entertaining True or False trivia statements across 7 categories.

export const TF_QUESTIONS = [
  // --- SCIENCE AND TECHNOLOGY (5) ---
  {
    id: 'sci-1',
    category: 'Science & Technology',
    statement: 'Lightning never strikes the same place twice.',
    answer: false,
    explanation: 'Tall structures like skyscrapers and radio towers are struck by lightning dozens of times every year.',
  },
  {
    id: 'sci-2',
    category: 'Science & Technology',
    statement: 'A day on Venus is longer than a year on Venus.',
    answer: true,
    explanation: 'Venus spins very slowly on its axis (243 Earth days) while orbiting the Sun in about 225 Earth days.',
  },
  {
    id: 'sci-3',
    category: 'Science & Technology',
    statement: 'Sound travels faster in water than it does in air.',
    answer: true,
    explanation: 'Because water molecules are packed much closer together than air molecules, sound travels roughly 4 times faster underwater.',
  },
  {
    id: 'sci-4',
    category: 'Science & Technology',
    statement: 'The first computer mouse was made of wood.',
    answer: true,
    explanation: 'Douglas Engelbart built the first prototype computer mouse in 1964 out of a hollowed-out block of wood with two metal wheels.',
  },
  {
    id: 'sci-5',
    category: 'Science & Technology',
    statement: 'Goldfish only have a three-second memory.',
    answer: false,
    explanation: 'Studies show goldfish can actually remember things for months and can even be trained to recognize feeding schedules.',
  },

  // --- ANIMALS AND NATURE (5) ---
  {
    id: 'ani-1',
    category: 'Animals & Nature',
    statement: 'Octopuses have three hearts.',
    answer: true,
    explanation: 'Two hearts pump blood to the gills, while the third heart circulates blood to the rest of the body.',
  },
  {
    id: 'ani-2',
    category: 'Animals & Nature',
    statement: 'Sharks are mammals because they give birth to live young.',
    answer: false,
    explanation: 'Sharks are cartilaginous fish, not mammals. They breathe through gills rather than lungs.',
  },
  {
    id: 'ani-3',
    category: 'Animals & Nature',
    statement: 'A group of flamingos is called a "flamboyance".',
    answer: true,
    explanation: 'Yes! Because of their bright pink feathers and dramatic poses, a flock of flamingos is officially called a flamboyance.',
  },
  {
    id: 'ani-4',
    category: 'Animals & Nature',
    statement: 'Koalas have fingerprints almost identical to human fingerprints.',
    answer: true,
    explanation: 'Even under a microscope, koala fingerprints look remarkably similar to human ones, with unique loops and whorls.',
  },
  {
    id: 'ani-5',
    category: 'Animals & Nature',
    statement: 'Bulls get angry specifically because they see the color red.',
    answer: false,
    explanation: 'Cattle are actually red-green colorblind; bulls charge at the movement of the cape, not its red color.',
  },

  // --- FOOD FACTS (5) ---
  {
    id: 'foo-1',
    category: 'Food Facts',
    statement: 'Honey is the only natural food that practically never spoils.',
    answer: true,
    explanation: 'Low moisture, high acidity, and natural hydrogen peroxide prevent bacteria from growing in properly sealed honey.',
  },
  {
    id: 'foo-2',
    category: 'Food Facts',
    statement: 'Bananas grow on trees.',
    answer: false,
    explanation: 'Banana plants are actually giant herbs, and the "trunk" is made of tightly packed leaf stems rather than wood.',
  },
  {
    id: 'foo-3',
    category: 'Food Facts',
    statement: 'Strawberries are not botanically classified as berries, while bananas are.',
    answer: true,
    explanation: 'Botanically, berries have seeds inside the flesh (like bananas and grapes), whereas strawberries have seeds on the outside.',
  },
  {
    id: 'foo-4',
    category: 'Food Facts',
    statement: 'White chocolate contains no cocoa solids.',
    answer: true,
    explanation: 'White chocolate is made from cocoa butter, sugar, and milk solids, without the dark cocoa solids found in milk or dark chocolate.',
  },
  {
    id: 'foo-5',
    category: 'Food Facts',
    statement: 'Carrots were originally all bright orange.',
    answer: false,
    explanation: 'Early cultivated carrots were mostly purple and yellow; orange carrots became popular in the 17th century.',
  },

  // --- GEOGRAPHY (5) ---
  {
    id: 'geo-1',
    category: 'Geography',
    statement: 'Australia is wider than the Moon.',
    answer: true,
    explanation: 'Australia stretches roughly 4,000 km from east to west, while the Moon’s diameter is about 3,474 km.',
  },
  {
    id: 'geo-2',
    category: 'Geography',
    statement: 'The Sahara Desert is the largest desert on Earth.',
    answer: false,
    explanation: 'Antarctica is technically the largest desert on Earth because a desert is defined by low precipitation, not heat.',
  },
  {
    id: 'geo-3',
    category: 'Geography',
    statement: 'Canada has more lakes than the rest of the world combined.',
    answer: true,
    explanation: 'Canada is home to over 2 million lakes, accounting for more than 60% of all natural lakes on the planet.',
  },
  {
    id: 'geo-4',
    category: 'Geography',
    statement: 'Mount Everest is the closest point on Earth to the Moon.',
    answer: false,
    explanation: 'Because Earth bulges at the equator, Mount Chimborazo in Ecuador is actually farther from Earth’s center and closer to space.',
  },
  {
    id: 'geo-5',
    category: 'Geography',
    statement: 'Istanbul is the only major city located on two continents.',
    answer: true,
    explanation: 'Istanbul straddles the Bosphorus Strait, with one side in Europe and the other in Asia.',
  },

  // --- MOVIES AND ENTERTAINMENT (5) ---
  {
    id: 'mov-1',
    category: 'Movies & Entertainment',
    statement: 'Toy Story (1995) was the first feature-length film made entirely with computer animation.',
    answer: true,
    explanation: 'Pixar’s Toy Story pioneered full-length CGI animation and changed the film industry forever.',
  },
  {
    id: 'mov-2',
    category: 'Movies & Entertainment',
    statement: 'In The Wizard of Oz, Dorothy’s slippers were originally silver in the book.',
    answer: true,
    explanation: 'L. Frank Baum wrote them as silver shoes, but Hollywood changed them to ruby slippers to show off Technicolor.',
  },
  {
    id: 'mov-3',
    category: 'Movies & Entertainment',
    statement: 'Darth Vader says "Luke, I am your father" in The Empire Strikes Back.',
    answer: false,
    explanation: 'This is one of the most famous misquotes in cinema; the actual line is "No, I am your father."',
  },
  {
    id: 'mov-4',
    category: 'Movies & Entertainment',
    statement: 'The Oscars statue is made of solid gold.',
    answer: false,
    explanation: 'Academy Award statuettes are made of gold-plated bronze (britannium core in earlier decades), not solid gold.',
  },
  {
    id: 'mov-5',
    category: 'Movies & Entertainment',
    statement: 'Walt Disney voiced Mickey Mouse himself in the early cartoons.',
    answer: true,
    explanation: 'Walt Disney provided Mickey’s iconic falsetto voice from 1928 until 1947.',
  },

  // --- WEIRD FACTS (5) ---
  {
    id: 'wrd-1',
    category: 'Weird Facts',
    statement: 'Cleopatra lived closer in time to the invention of the iPhone than to the building of the Great Pyramid.',
    answer: true,
    explanation: 'The Great Pyramid was built around 2560 BCE, while Cleopatra lived around 30 BCE—about 2,000 years before the iPhone.',
  },
  {
    id: 'wrd-2',
    category: 'Weird Facts',
    statement: 'Oxford University is older than the Aztec Empire.',
    answer: true,
    explanation: 'Teaching at Oxford began around 1096, whereas the Aztec Empire was founded in 1428.',
  },
  {
    id: 'wrd-3',
    category: 'Weird Facts',
    statement: 'Humans glow faintly in the dark, though it is too dim for our eyes to see.',
    answer: true,
    explanation: 'Bioluminescence from chemical reactions in human cells emits light about 1,000 times weaker than the human eye can detect.',
  },
  {
    id: 'wrd-4',
    category: 'Weird Facts',
    statement: 'Napoleon Bonaparte was unusually short for his time.',
    answer: false,
    explanation: 'Napoleon was about 5 ft 6 in (168 cm), which was actually slightly taller than the average French man of his era.',
  },
  {
    id: 'wrd-5',
    category: 'Weird Facts',
    statement: 'There are more possible iterations of a chess game than atoms in the observable universe.',
    answer: true,
    explanation: 'Known as the Shannon number, the estimated number of chess game variations is around 10^120.',
  },

  // --- GENERAL KNOWLEDGE (5) ---
  {
    id: 'gen-1',
    category: 'General Knowledge',
    statement: 'The Eiffel Tower can grow taller during hot summer days.',
    answer: true,
    explanation: 'Thermal expansion causes the iron structure to expand in heat, making it up to 15 cm taller in summer.',
  },
  {
    id: 'gen-2',
    category: 'General Knowledge',
    statement: 'A standard piano has 88 keys.',
    answer: true,
    explanation: 'Modern pianos have 52 white keys and 36 black keys, totaling 88 keys.',
  },
  {
    id: 'gen-3',
    category: 'General Knowledge',
    statement: 'The Olympic Games are held every two years for the Summer Games.',
    answer: false,
    explanation: 'Both the Summer and Winter Olympics are held every four years, staggered two years apart.',
  },
  {
    id: 'gen-4',
    category: 'General Knowledge',
    statement: 'Coffee beans are actually the seeds of a cherry-like fruit.',
    answer: true,
    explanation: 'Coffee grows as bright red or yellow cherries, and the "beans" are the roasted pits inside.',
  },
  {
    id: 'gen-5',
    category: 'General Knowledge',
    statement: 'Glass is technically a slow-moving liquid at room temperature.',
    answer: false,
    explanation: 'Glass is an amorphous solid; old cathedral windows are thicker at the bottom due to how they were manufactured, not flowing.',
  },
];
