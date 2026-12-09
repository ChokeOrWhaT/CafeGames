// Safe, voluntary, cafe-friendly Truth & Dare prompts across 5 categories & 3 difficulty levels.

export const TD_CATEGORIES = ['All', 'Funny', 'Friendship', 'College', 'Food', 'Crazy'];
export const TD_DIFFICULTIES = ['Mild', 'Medium', 'Spicy'];

export const TD_PROMPTS = [
  // --- TRUTHS ---
  { id: 't-1', type: 'truth', category: 'Funny', difficulty: 'Mild', text: "What's the funniest lie you've ever told?" },
  { id: 't-2', type: 'truth', category: 'Funny', difficulty: 'Medium', text: "What's your most embarrassing moment in public?" },
  { id: 't-3', type: 'truth', category: 'Funny', difficulty: 'Spicy', text: "What's the weirdest thing you've ever done when nobody was watching?" },
  { id: 't-4', type: 'truth', category: 'Friendship', difficulty: 'Mild', text: "What's one thing your friends don't know about you?" },
  { id: 't-5', type: 'truth', category: 'Friendship', difficulty: 'Medium', text: 'Who in this group would survive longest on a deserted island and why?' },
  { id: 't-6', type: 'truth', category: 'Friendship', difficulty: 'Spicy', text: 'Have you ever pretended to like a gift from a friend? What was it?' },
  { id: 't-7', type: 'truth', category: 'College', difficulty: 'Mild', text: "What's the lamest excuse you've used to skip a class or meeting?" },
  { id: 't-8', type: 'truth', category: 'College', difficulty: 'Medium', text: 'Who was your first crush?' },
  { id: 't-9', type: 'truth', category: 'College', difficulty: 'Spicy', text: "What's the most chaotic all-nighter story you have?" },
  { id: 't-10', type: 'truth', category: 'Food', difficulty: 'Mild', text: "What's a weird food combination you secretly love?" },
  { id: 't-11', type: 'truth', category: 'Food', difficulty: 'Medium', text: 'Have you ever dropped food on the floor and still eaten it?' },
  { id: 't-12', type: 'truth', category: 'Food', difficulty: 'Spicy', text: "What's the most expensive meal you've had that wasn't worth it?" },
  { id: 't-13', type: 'truth', category: 'Crazy', difficulty: 'Mild', text: 'If you could swap lives with anyone at this table for a day, who would it be?' },
  { id: 't-14', type: 'truth', category: 'Crazy', difficulty: 'Medium', text: "What's the most impulsive purchase you've ever made?" },
  { id: 't-15', type: 'truth', category: 'Crazy', difficulty: 'Spicy', text: "What's a secret talent or hidden obsession you're slightly embarrassed about?" },

  // --- DARES (All safe, voluntary, and cafe-appropriate) ---
  { id: 'd-1', type: 'dare', category: 'Funny', difficulty: 'Mild', text: 'Talk in a funny accent until your next turn.' },
  { id: 'd-2', type: 'dare', category: 'Funny', difficulty: 'Medium', text: 'Do your best celebrity impression for 10 seconds.' },
  { id: 'd-3', type: 'dare', category: 'Funny', difficulty: 'Spicy', text: 'Sing a song chorus out loud at the table for 15 seconds.' },
  { id: 'd-4', type: 'dare', category: 'Friendship', difficulty: 'Mild', text: 'Give everyone at the table a genuine, specific compliment.' },
  { id: 'd-5', type: 'dare', category: 'Friendship', difficulty: 'Medium', text: 'Let another player choose your nickname for the rest of the game.' },
  { id: 'd-6', type: 'dare', category: 'Friendship', difficulty: 'Spicy', text: 'Let the group pick a funny selfie pose and take a group photo!' },
  { id: 'd-7', type: 'dare', category: 'College', difficulty: 'Mild', text: 'Recite the alphabet backwards as fast as you can.' },
  { id: 'd-8', type: 'dare', category: 'College', difficulty: 'Medium', text: 'Explain your favorite movie plot in 15 seconds using only dramatic gestures.' },
  { id: 'd-9', type: 'dare', category: 'College', difficulty: 'Spicy', text: 'Give a 20-second motivational speech about why coffee is essential for survival.' },
  { id: 'd-10', type: 'dare', category: 'Food', difficulty: 'Mild', text: 'Rate the last thing you ate or drank like a dramatic TV food critic.' },
  { id: 'd-11', type: 'dare', category: 'Food', difficulty: 'Medium', text: 'Describe your dream pizza topping combination and defend it passionately.' },
  { id: 'd-12', type: 'dare', category: 'Food', difficulty: 'Spicy', text: 'Balance a spoon or napkin on your nose or head for 10 seconds without laughing.' },
  { id: 'd-13', type: 'dare', category: 'Crazy', difficulty: 'Mild', text: 'Do a silent slow-motion reaction to winning the lottery.' },
  { id: 'd-14', type: 'dare', category: 'Crazy', difficulty: 'Medium', text: 'Speak only in questions until the next player finishes their turn.' },
  { id: 'd-15', type: 'dare', category: 'Crazy', difficulty: 'Spicy', text: 'Invent a 10-second jingle for this cafe and perform it!' },
];
