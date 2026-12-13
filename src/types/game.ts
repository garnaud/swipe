export type GaugeId = 'souverainete' | 'cooperation' | 'cohesion' | 'durabilite';

export type CardTier = 'fondamental' | 'auteur' | 'etude_de_cas' | 'soupape';

export interface GaugeDefinition {
  id: GaugeId;
  label: string;
  icon: 'shield' | 'globe' | 'users' | 'scale';
}

export interface Pedagogy {
  jalon_programme: string;
  notions: string[];
  a_retenir_copie: string;
}

export interface CardChoice {
  label: string;
  effects: Record<GaugeId, number>;
  feedback: string;
}

export interface Card {
  id: string;
  tier: CardTier;
  weight: number;
  speaker: string;
  prompt: string;
  pedagogy: Pedagogy;
  left: CardChoice;
  right: CardChoice;
}

export interface DeckData {
  deck_id: string;
  title: string;
  subject: string;
  bac_session: string;
  gauges: GaugeDefinition[];
  initial_gauges: Record<GaugeId, number>;
  total_cards: number;
  cards: Card[];
}

export type GameMode = 'bac_challenge' | 'full_deck' | 'tier_fondamental' | 'tier_auteur' | 'tier_etude_de_cas' | 'campaign';

export interface CampaignAct {
  actNumber: number;
  title: string;
  subtitle: string;
  historicalPeriod: string;
  narrativeIntro: string;
  cardCount: number;
}

export interface HistoryEntry {
  card: Card;
  choice: 'left' | 'right';
  choiceLabel: string;
  feedback: string;
  effects: Record<GaugeId, number>;
  previousGauges: Record<GaugeId, number>;
  newGauges: Record<GaugeId, number>;
  turn: number;
}

export interface GameOverInfo {
  gaugeId: GaugeId;
  type: 'too_low' | 'too_high';
  title: string;
  description: string;
  historicalContext: string;
}

export interface GameState {
  gauges: Record<GaugeId, number>;
  deck: Card[];
  currentCardIndex: number;
  history: HistoryEntry[];
  isGameOver: boolean;
  gameOverInfo: GameOverInfo | null;
  isVictory: boolean;
  turnCount: number;
  targetTurns: number;
  mode: GameMode;
  lastFeedback: {
    speaker: string;
    choiceLabel: string;
    feedback: string;
    effects: Record<GaugeId, number>;
  } | null;
  isExplaining?: boolean;
  explainedChoice?: {
    direction: 'left' | 'right';
    label: string;
    feedback: string;
    effects: Record<GaugeId, number>;
  } | null;
  campaignAct?: number;
  showActIntro?: boolean;
}
