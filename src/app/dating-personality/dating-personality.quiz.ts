/** Dating personality quiz data. Scores stay on the device; nothing here is personal data. */

export interface QuizAnswer {
  text: string;
  type: string;
}

export interface QuizQuestion {
  prompt: string;
  answers: QuizAnswer[];
}

export interface QuizResult {
  slug: string;
  name: string;
  emoji: string;
  tagline: string;
  blurb: string;
  traits: string[];
  dateIdea: string;
  shareLine: string;
}

export const QUIZ_RESULTS: QuizResult[] = [
  {
    slug: 'coffee-shop-philosopher',
    name: 'The Coffee-Shop Philosopher',
    emoji: '☕',
    tagline: 'You came for the conversation. The latte is just a prop.',
    blurb: 'You would rather unpack a weird opinion over coffee than survive another small-talk interview. You notice when someone actually listens, you ask the follow-up, and you can make a Tuesday feel like a plot twist. Looks fade into the background once the talk gets good — which is exactly the point.',
    traits: ['Follow-up questions as a love language', 'Allergic to “just ask” bios', 'Will defend a mildly controversial snack take'],
    dateIdea: 'Two coffees, one shared pastry, and a question you actually want the answer to.',
    shareLine: 'I got The Coffee-Shop Philosopher on the Ugly Schmucks dating personality quiz.'
  },
  {
    slug: 'chaos-gremlin',
    name: 'The Chaos Gremlin',
    emoji: '🃏',
    tagline: 'If the date is not a little ridiculous, is it even a date?',
    blurb: 'You flirt by being funny on purpose. Awkward silences are just unused material. You want someone who can volley a joke, survive a chaotic plan, and not take themselves too seriously. Charm, for you, is timing — not a jawline.',
    traits: ['Joke first, logistics later', 'Turns a boring plan into a bit', 'Keeps the group chat undefeated'],
    dateIdea: 'Arcade, loser buys slushies, winner picks the next ridiculous stop.',
    shareLine: 'I got The Chaos Gremlin on the Ugly Schmucks dating personality quiz.'
  },
  {
    slug: 'slow-burn-romantic',
    name: 'The Slow-Burn Romantic',
    emoji: '🕯️',
    tagline: 'You are not here for a highlight reel. You are here for the long scene.',
    blurb: 'You notice the small things: the remembered coffee order, the check-in text, the plan that was actually a plan. You do not rush chemistry, and you do not confuse intensity with interest. The right person feels easy to be around, even when nobody is performing.',
    traits: ['Remembers the tiny details', 'Prefers steady over flashy', 'Sincere texts, zero strategy'],
    dateIdea: 'A walk with no agenda, then somewhere warm if the conversation is still going.',
    shareLine: 'I got The Slow-Burn Romantic on the Ugly Schmucks dating personality quiz.'
  },
  {
    slug: 'hype-friend',
    name: 'The Hype Friend',
    emoji: '📣',
    tagline: 'You date like a supportive group chat with better snacks.',
    blurb: 'You bring energy, you notice effort, and you make people feel like the main character without making it weird. Low curiosity is your ick. You want someone who shows up, laughs loud, and is actually glad to be there.',
    traits: ['Celebrates the other person out loud', 'Plans the fun, then shows up', 'Will recap the date to friends immediately'],
    dateIdea: 'Something lively — a market, a show, a ridiculous dessert — and a play-by-play afterward.',
    shareLine: 'I got The Hype Friend on the Ugly Schmucks dating personality quiz.'
  },
  {
    slug: 'quiet-spark',
    name: 'The Quiet Spark',
    emoji: '✨',
    tagline: 'Low volume. High signal. You would rather have one real talk than ten loud ones.',
    blurb: 'You are not shy so much as selective. You clock when someone is performing, and you light up when the conversation gets specific. Comfortable silence is a green flag. You do not need a packed room to feel a spark — you need someone who is actually paying attention.',
    traits: ['Reads the profile before saying hi', 'Fine with a pause in the conversation', 'Prefers depth over a packed calendar'],
    dateIdea: 'Bookstore or a quiet corner table, phones away, one good question ready.',
    shareLine: 'I got The Quiet Spark on the Ugly Schmucks dating personality quiz.'
  },
  {
    slug: 'adventure-snack',
    name: 'The Adventure Snack',
    emoji: '🗺️',
    tagline: 'You would rather do a thing together than interview each other over dinner.',
    blurb: 'Shared plans are how you figure people out. A walk, a market, a “want to go see that?” text — that is your pace. You are easy to be around because you already brought the idea. The right person is game, curious, and not waiting for a perfect Instagram moment.',
    traits: ['Shows up with a plan', 'Activity beats a stiff dinner', 'Already thinking of the next stop'],
    dateIdea: 'A short outing with a tiny mission: best mural, weirdest snack, sunset bench.',
    shareLine: 'I got The Adventure Snack on the Ugly Schmucks dating personality quiz.'
  }
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    prompt: 'Your ideal first date is…',
    answers: [
      {text: 'A quiet coffee where the conversation actually goes somewhere', type: 'coffee-shop-philosopher'},
      {text: 'Something ridiculous you can laugh about later', type: 'chaos-gremlin'},
      {text: 'A walk with no agenda and nobody performing', type: 'slow-burn-romantic'},
      {text: 'Whatever gets you both a little too excited', type: 'hype-friend'}
    ]
  },
  {
    prompt: 'A match just says “hey.” You…',
    answers: [
      {text: 'Ask something that proves you read their profile', type: 'quiet-spark'},
      {text: 'Suggest doing a thing, not texting forever', type: 'adventure-snack'},
      {text: 'Reply like a person, not a pickup line', type: 'coffee-shop-philosopher'},
      {text: 'Send a joke and see if they can keep up', type: 'chaos-gremlin'}
    ]
  },
  {
    prompt: 'Friends would describe your dating style as…',
    answers: [
      {text: 'Patient. You do not rush a good thing', type: 'slow-burn-romantic'},
      {text: 'Loud in the best way. You hype people up', type: 'hype-friend'},
      {text: 'Selective. One real talk beats ten small ones', type: 'quiet-spark'},
      {text: 'Always down if the plan involves leaving the house', type: 'adventure-snack'}
    ]
  },
  {
    prompt: 'The green flag that gets you is…',
    answers: [
      {text: 'They ask follow-up questions', type: 'coffee-shop-philosopher'},
      {text: 'They remember the small thing you mentioned last week', type: 'slow-burn-romantic'},
      {text: 'They are comfortable with a little silence', type: 'quiet-spark'},
      {text: 'They say “want to go see that?” and mean tonight', type: 'adventure-snack'}
    ]
  },
  {
    prompt: 'Your dating ick is…',
    answers: [
      {text: 'Taking themselves way too seriously', type: 'chaos-gremlin'},
      {text: 'Low energy and zero curiosity', type: 'hype-friend'},
      {text: 'A bio that is just “ask me anything”', type: 'coffee-shop-philosopher'},
      {text: 'Performing for the photo instead of talking', type: 'quiet-spark'}
    ]
  },
  {
    prompt: 'After a good date, you…',
    answers: [
      {text: 'Replay the funniest moment, not the outfit', type: 'chaos-gremlin'},
      {text: 'Send something sincere, not a strategy', type: 'slow-burn-romantic'},
      {text: 'Tell your friends every detail, immediately', type: 'hype-friend'},
      {text: 'Already thinking of the next place to take them', type: 'adventure-snack'}
    ]
  }
];

export function resultBySlug(slug: string): QuizResult {
  for (let i = 0; i < QUIZ_RESULTS.length; i++) {
    if (QUIZ_RESULTS[i].slug === slug) {
      return QUIZ_RESULTS[i];
    }
  }
  return null;
}

/** Highest score wins. Ties break by the fixed result order above. */
export function scoreQuiz(choices: number[]): QuizResult {
  const scores: {[slug: string]: number} = {};
  QUIZ_RESULTS.forEach(r => { scores[r.slug] = 0; });
  for (let i = 0; i < QUIZ_QUESTIONS.length; i++) {
    const pick = choices[i];
    const question = QUIZ_QUESTIONS[i];
    if (pick == null || !question || !question.answers[pick]) {
      continue;
    }
    scores[question.answers[pick].type] += 2;
  }
  let best = QUIZ_RESULTS[0];
  for (let i = 1; i < QUIZ_RESULTS.length; i++) {
    if (scores[QUIZ_RESULTS[i].slug] > scores[best.slug]) {
      best = QUIZ_RESULTS[i];
    }
  }
  return best;
}

export const QUIZ_SLUGS = QUIZ_RESULTS.map(r => r.slug);
