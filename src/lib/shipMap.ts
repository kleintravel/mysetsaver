export type ShipZone = 'FWD' | 'MID' | 'AFT';
export type SpotCategory = 'stage' | 'dining' | 'bar' | 'info';

export interface ShipSpot {
  id: string;
  name: string;
  aliases?: string[];
  deck: number;
  zone: ShipZone;
  category: SpotCategory;
  description: string;
}

export interface DeckInfo {
  deck: number;
  label: string;
  spots: ShipSpot[];
}

export const JOY_SPOTS: ShipSpot[] = [
  // Deck 19
  {
    id: 'speedway',
    name: 'Joy Speedway',
    aliases: ['Speedway'],
    deck: 19,
    zone: 'AFT',
    category: 'info',
    description: 'E.N.D.Y 500 Go-Kart Track (Top Deck Aft).',
  },
  // Deck 17
  {
    id: 'le-bistro',
    name: 'Le Bistro',
    deck: 17,
    zone: 'FWD',
    category: 'dining',
    description: 'French Specialty Dining (Deck 17 Forward).',
  },
  {
    id: 'spice-h2o',
    name: 'Spice H2O',
    deck: 17,
    zone: 'AFT',
    category: 'stage',
    description: 'Outdoor Aft Stage, Late-Night Sidequests & Pool Deck overflow.',
  },
  // Deck 16
  {
    id: 'pool-deck',
    name: 'Pool Deck',
    aliases: ['Pool Deck Stage'],
    deck: 16,
    zone: 'MID',
    category: 'stage',
    description: 'Main Outdoor Headliner Stage & Sail Away Family Photo.',
  },
  {
    id: 'waves-pool-bar',
    name: 'Waves Pool Bar',
    deck: 16,
    zone: 'MID',
    category: 'bar',
    description: 'Main outdoor pool bar right by the Pool Deck Stage (Deck 16 Mid).',
  },
  {
    id: 'surf-bar',
    name: 'Surf Bar',
    deck: 16,
    zone: 'MID',
    category: 'bar',
    description: 'Outdoor sun-deck bar near the Pool Deck (Deck 16 Mid).',
  },
  // Deck 15
  {
    id: 'observation-merch',
    name: 'Observation Lounge (Merch Store)',
    aliases: ['Observation Lounge', 'Merch Store Hours'],
    deck: 15,
    zone: 'FWD',
    category: 'info',
    description: 'Official E.N.D. Cruise Merch Store & panoramic forward lounge.',
  },
  {
    id: 'starbucks-15',
    name: 'Starbucks (Observation Lounge)',
    aliases: ['Starbucks', 'Starbucks Deck 15'],
    deck: 15,
    zone: 'FWD',
    category: 'bar',
    description: 'Starbucks coffee counter right outside the Observation Lounge (Deck 15 Forward).',
  },
  {
    id: 'observation-bar',
    name: 'Observation Lounge Bar',
    deck: 15,
    zone: 'FWD',
    category: 'bar',
    description: 'Full-service indoor bar with 180-degree forward ocean views (Deck 15 Forward).',
  },
  // Deck 8
  {
    id: 'food-republic',
    name: 'Food Republic',
    deck: 8,
    zone: 'FWD',
    category: 'dining',
    description: 'Specialty Dining, Friends of Bill W., & TCG Open Play.',
  },
  {
    id: 'district-brewhouse',
    name: 'District Brewhouse',
    aliases: ['The District Brew House'],
    deck: 8,
    zone: 'FWD',
    category: 'stage',
    description: 'Off-Key Karaoke, Sing It Sad Karaoke & craft beer hall (Deck 8 Forward).',
  },
  {
    id: 'humidor-cigar',
    name: 'The Humidor Cigar Lounge',
    aliases: ['Humidor'],
    deck: 8,
    zone: 'FWD',
    category: 'bar',
    description: 'Enclosed indoor cigar & spirits lounge (Deck 8 Forward).',
  },
  {
    id: 'la-cucina',
    name: 'La Cucina',
    deck: 8,
    zone: 'FWD',
    category: 'dining',
    description: 'Italian Specialty Dining & Autograph Sessions.',
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    aliases: ['Ocean Blue + La Cucina'],
    deck: 8,
    zone: 'MID',
    category: 'dining',
    description: 'Seafood Specialty Dining & Autograph Sessions.',
  },
  {
    id: 'sugarcane-mojito',
    name: 'Sugarcane Mojito Bar',
    aliases: ['Sugarcane'],
    deck: 8,
    zone: 'MID',
    category: 'bar',
    description: 'Freshly muddled mojitos & rum cocktails (Deck 8 Mid / Waterfront).',
  },
  {
    id: 'cavern-club',
    name: 'The Cavern Club',
    aliases: ['Cavern Club'],
    deck: 8,
    zone: 'MID',
    category: 'bar',
    description: 'Live rock-and-roll lounge & bar (Deck 8 Mid).',
  },
  {
    id: 'cellars-wine-bar',
    name: 'The Cellars Wine Bar',
    aliases: ['The Cellars'],
    deck: 8,
    zone: 'MID',
    category: 'bar',
    description: 'Michael Mondavi Family Wine Bar (Deck 8 Mid).',
  },
  {
    id: 'a-list-bar',
    name: 'The A-List Bar',
    aliases: ['A-List Bar'],
    deck: 8,
    zone: 'AFT',
    category: 'bar',
    description: 'Cocktail lounge near Cagney’s Steakhouse (Deck 8 Aft).',
  },
  {
    id: 'cagneys',
    name: "Cagney's Steakhouse",
    aliases: ["Cagney's"],
    deck: 8,
    zone: 'AFT',
    category: 'dining',
    description: "Steakhouse Specialty Dining & Helena's Kitchen.",
  },
  // Deck 7
  {
    id: 'joy-theater',
    name: 'Joy Theater',
    deck: 7,
    zone: 'FWD',
    category: 'stage',
    description: 'Main Indoor Theater — arrive early when Doors Open times are listed.',
  },
  {
    id: 'the-local',
    name: 'The Local Bar & Grill',
    aliases: ['The Local'],
    deck: 7,
    zone: 'MID',
    category: 'bar',
    description: '24/7 pub food & full bar overlooking the Atrium (Deck 7 Mid).',
  },
  {
    id: 'skyline-bar',
    name: 'Skyline Bar',
    deck: 7,
    zone: 'MID',
    category: 'bar',
    description: 'Casino video-wall bar & lounge (Deck 7 Mid).',
  },
  {
    id: 'casino-tattoo',
    name: 'Casino / Liberty Tattoo',
    aliases: ['Casino High Roller Room', 'Liberty Tattoo', 'Casino'],
    deck: 7,
    zone: 'MID',
    category: 'info',
    description: 'Liberty Tattoo (High Roller Room) & Late-Night Sidequests.',
  },
  {
    id: 'manhattan',
    name: 'Manhattan',
    deck: 7,
    zone: 'AFT',
    category: 'stage',
    description: 'Aft Club Stage (Deck 7 Aft).',
  },
  // Deck 6
  {
    id: 'q-texas',
    name: 'Q Texas Smokehouse',
    deck: 6,
    zone: 'FWD',
    category: 'stage',
    description: 'Comedy Shows, Live Band Karaoke, Club Sets & BBQ.',
  },
  {
    id: 'atrium',
    name: 'Atrium',
    aliases: ['Atrium Stage', 'Atrium Alcove', 'Guest Services'],
    deck: 6,
    zone: 'MID',
    category: 'stage',
    description: 'Atrium Stage, Sixthman Guest Services, HeartSupport PenPals & Barbershop.',
  },
  {
    id: 'atrium-bar',
    name: 'Atrium Bar',
    deck: 6,
    zone: 'MID',
    category: 'bar',
    description: 'Central grand Atrium bar (Deck 6 Mid).',
  },
  {
    id: 'maltings-whiskey',
    name: 'Maltings Whiskey Bar',
    aliases: ['Maltings'],
    deck: 6,
    zone: 'MID',
    category: 'bar',
    description: 'Whiskey & craft cocktail lounge (Deck 6 Mid).',
  },
  {
    id: 'the-social',
    name: 'The Social',
    deck: 6,
    zone: 'MID',
    category: 'stage',
    description: 'Late-Night Club Stage, Podcasts, Fitness & Activities.',
  },
  {
    id: 'teppanyaki',
    name: 'Teppanyaki',
    deck: 6,
    zone: 'MID',
    category: 'dining',
    description: 'Hibachi Specialty Dining (Deck 6 Mid).',
  },
  {
    id: 'mixx-bar',
    name: 'Mixx Bar',
    deck: 6,
    zone: 'AFT',
    category: 'bar',
    description: 'Cocktail bar between Taste & Savor main dining rooms (Deck 6 Aft).',
  },
  // Deck 5
  {
    id: 'starbucks-5',
    name: 'Starbucks (Deck 5 / Atrium)',
    aliases: ['Starbucks', 'Starbucks Deck 5'],
    deck: 5,
    zone: 'MID',
    category: 'bar',
    description: 'Dedicated Starbucks coffee counter near the Atrium & Guest Services (Deck 5 Mid).',
  },
];

export const JOY_DECKS: DeckInfo[] = [19, 17, 16, 15, 8, 7, 6, 5].map((deck) => ({
  deck,
  label: `Deck ${deck}`,
  spots: JOY_SPOTS.filter((s) => s.deck === deck),
}));

export function parseCabinDeck(cabinNumber: string): number | null {
  const digits = cabinNumber.replace(/\D/g, '');
  if (digits.length === 5) {
    const d = Number(digits.slice(0, 2));
    return d >= 10 && d <= 18 ? d : null;
  }
  if (digits.length === 4) {
    const d = Number(digits.slice(0, 1));
    return d >= 5 && d <= 9 ? d : null;
  }
  return null;
}

export function findVenueSpot(venueName: string): ShipSpot | null {
  const q = venueName.trim().toLowerCase();
  if (!q) return null;
  return (
    JOY_SPOTS.find(
      (s) =>
        s.name.toLowerCase() === q ||
        s.aliases?.some((a) => a.toLowerCase() === q) ||
        q.includes(s.name.toLowerCase()) ||
        s.name.toLowerCase().includes(q),
    ) ?? null
  );
}

export function getElevatorTip(
  zone: ShipZone,
  cabinDeck: number | null,
  targetDeck: number,
): string {
  const bank =
    zone === 'FWD'
      ? 'Use Forward (FWD) elevators/stairs'
      : zone === 'AFT'
        ? 'Use Aft (AFT) elevators/stairs'
        : 'Midship — accessible from either Forward or Aft elevators';

  if (cabinDeck === null) return bank;
  const diff = targetDeck - cabinDeck;
  if (diff === 0) return `${bank} • Same deck as your cabin (Deck ${cabinDeck})`;
  const dir = diff > 0 ? `up ${diff}` : `down ${Math.abs(diff)}`;
  return `${bank} • Go ${dir} ${Math.abs(diff) === 1 ? 'deck' : 'decks'} from your cabin (Deck ${cabinDeck})`;
}

export interface ShipOrigin {
  deck: number;
  zone?: ShipZone;
  label?: string;
}

export interface ShipDirections {
  headline: string;
  steps: string[];
}

export function getShipDirections(
  from: ShipOrigin | null,
  to: ShipSpot,
  stepFree = false,
): ShipDirections {
  if (!from) {
    return {
      headline: `Head to Deck ${to.deck}, ${to.zone}`,
      steps: [
        stepFree
          ? `Use ${to.zone === 'AFT' ? 'Aft (AFT)' : 'Forward (FWD)'} elevator bank (step-free) to Deck ${to.deck}.`
          : getElevatorTip(to.zone, null, to.deck),
      ],
    };
  }

  const diff = to.deck - from.deck;
  const deckWord = Math.abs(diff) === 1 ? 'deck' : 'decks';
  const deckMove =
    diff === 0
      ? `Stay on Deck ${to.deck}`
      : diff > 0
        ? `Go UP ${diff} ${deckWord} (Deck ${from.deck} → Deck ${to.deck})`
        : `Go DOWN ${Math.abs(diff)} ${deckWord} (Deck ${from.deck} → Deck ${to.deck})`;

  const steps: string[] = [];

  if (diff === 0) {
    steps.push(
      stepFree
        ? `No elevator needed — stay on level Deck ${to.deck} corridor.`
        : `No elevator needed — you're already on Deck ${to.deck}.`,
    );
  } else {
    const modeSuffix = stepFree ? ' elevator bank (step-free)' : ' elevators or stairs';
    const bank =
      to.zone === 'FWD'
        ? `Take the Forward (FWD)${modeSuffix}`
        : to.zone === 'AFT'
          ? `Take the Aft (AFT)${modeSuffix}`
          : from.zone === 'FWD'
            ? `Take the Forward (FWD)${modeSuffix}`
            : from.zone === 'AFT'
              ? `Take the Aft (AFT)${modeSuffix}`
              : stepFree
                ? 'Take either Forward or Aft elevator bank (step-free)'
                : 'Take either Forward or Aft elevators';
    steps.push(`${bank} ${diff > 0 ? 'up' : 'down'} ${Math.abs(diff)} ${deckWord} to Deck ${to.deck}.`);
    if (stepFree) {
      steps.push('Allow a few extra minutes for ship elevator queues between sets.');
    }
  }

  if (from.zone && from.zone !== to.zone) {
    const walkText =
      to.zone === 'FWD'
        ? `Walk Forward (toward the bow) to ${to.name}.`
        : to.zone === 'AFT'
          ? `Walk Aft (toward the stern) to ${to.name}.`
          : from.zone === 'FWD'
            ? `Walk Aft toward Midship to ${to.name}.`
            : `Walk Forward toward Midship to ${to.name}.`;
    steps.push(walkText);
  } else if (from.zone && from.zone === to.zone) {
    steps.push(`Stay ${to.zone === 'MID' ? 'Midship' : to.zone} — ${to.name} is right nearby.`);
  }

  return {
    headline: deckMove,
    steps,
  };
}
