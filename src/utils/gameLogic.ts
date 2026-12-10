import type { Card, CardTier, GameMode, GameOverInfo, GaugeId } from '../types/game';
import rawData from '../data/hggsp_t2_guerre_paix_100.json';

export const allCards: Card[] = rawData.cards as Card[];

export const GAMEOVER_REASONS: Record<GaugeId, { too_low: GameOverInfo; too_high: GameOverInfo }> = {
  souverainete: {
    too_low: {
      gaugeId: 'souverainete',
      type: 'too_low',
      title: 'Capitulation & Perte de Souveraineté',
      description: "Votre État a perdu toute capacité d'auto-détermination et de défense. Une puissance étrangère vous place sous protectorat.",
      historicalContext: "Rappel HGGSP : L'ordre westphalien (1648) repose sur la souveraineté territoriale absolue et le monopole de la violence légitime. Sans souveraineté, l'État cesse d'exister comme acteur géopolitique."
    },
    too_high: {
      gaugeId: 'souverainete',
      type: 'too_high',
      title: 'Impérialisme Agressif & Isolement Belliqueux',
      description: "Votre militarisme forcené et votre mépris du droit international ont provoqué une coalition générale contre vous.",
      historicalContext: "Rappel HGGSP : Pour Clausewitz, la guerre est subordonnée à la politique. La recherche d'une hégémonie absolue sans compromis conduit à la « montée aux extrêmes » et à la défaite (ex : Napoléon en 1812-1815)."
    }
  },
  cooperation: {
    too_low: {
      gaugeId: 'cooperation',
      type: 'too_low',
      title: 'État Paria & Rupture Multilatérale',
      description: "Banni de l'ONU, sous embargo total et sans aucun allié, votre pays est incapable de faire face aux crises mondiales.",
      historicalContext: "Rappel HGGSP : La rupture avec la sécurité collective (Kant, Wilson, ONU) réactive l'anarchie hobbesienne où chaque État devient une menace mortelle pour ses voisins."
    },
    too_high: {
      gaugeId: 'cooperation',
      type: 'too_high',
      title: 'Dissolution dans le Supranationalisme',
      description: "À force de renoncer à toute initiative nationale au profit d'institutions lentes et divisées, vous n'avez pas su réagir à l'invasion.",
      historicalContext: "Rappel HGGSP : Comme l'ont montré Hans Morgenthau et Raymond Aron, l'idéalisme juridique ne peut se substituer à la défense de l'intérêt national face aux révisionnismes."
    }
  },
  cohesion: {
    too_low: {
      gaugeId: 'cohesion',
      type: 'too_low',
      title: 'Guerre Civile & Déliquescence Étatique',
      description: "Les fractures internes, ethniques et sociales ont dégénéré en insurrections incontrôlables. Le gouvernement a perdu le contrôle.",
      historicalContext: "Rappel HGGSP : Mary Kaldor analyse les « nouvelles guerres » : l'effondrement de la cohésion interne génère des guerres identitaires asymétriques financées par la prédation."
    },
    too_high: {
      gaugeId: 'cohesion',
      type: 'too_high',
      title: 'Dérive Totalitaire & Société Sous Cloche',
      description: "La quête absolue d'unanimité patriotique s'est transformée en dictature policière étouffant toute créativité et dissidence.",
      historicalContext: "Rappel HGGSP : Hannah Arendt démontre que la mobilisation permanente des foules contre un ennemi intérieur détruit la liberté politique et asphyxie la société civile."
    }
  },
  durabilite: {
    too_low: {
      gaugeId: 'durabilite',
      type: 'too_low',
      title: 'Faillite Économique & Pénurie Vitale',
      description: "Les caisses sont vides, les dettes insolvables et le rationnement épuise la population. L'effort stratégique s'arrête net.",
      historicalContext: "Rappel HGGSP : Paul Kennedy a mis en lumière la « surexpansion impériale » : l'épuisement financier et logistique est la cause première du déclin des grandes puissances."
    },
    too_high: {
      gaugeId: 'durabilite',
      type: 'too_high',
      title: 'Paralysie Pacifiste & Obsolescence',
      description: "Par crainte d'investir vos ressources dans la sécurité et l'innovation, votre appareil stratégique est devenu obsolète face à vos rivaux.",
      historicalContext: "Rappel HGGSP : L'économie de paix aveugle face aux réarmements voisins réitère l'illusion des démocraties des années 1930 face aux totalitarismes."
    }
  }
};

/**
 * Mélange aléatoire (Fisher-Yates)
 */
export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Construit le paquet initial en fonction du mode de jeu choisi
 */
export function buildDeckForMode(mode: GameMode): { deck: Card[]; targetTurns: number } {
  if (mode === 'tier_fondamental') {
    const cards = shuffleArray(allCards.filter(c => c.tier === 'fondamental'));
    return { deck: cards, targetTurns: cards.length };
  }
  if (mode === 'tier_auteur') {
    const cards = shuffleArray(allCards.filter(c => c.tier === 'auteur'));
    return { deck: cards, targetTurns: cards.length };
  }
  if (mode === 'tier_etude_de_cas') {
    const cards = shuffleArray(allCards.filter(c => c.tier === 'etude_de_cas'));
    return { deck: cards, targetTurns: cards.length };
  }
  if (mode === 'full_deck') {
    // 100 cartes avec alternance équilibrée
    const cards = shuffleArray(allCards);
    return { deck: cards, targetTurns: 100 };
  }

  // 'bac_challenge' : 25 cartes équilibrées (8 fondamentaux, 8 auteurs, 8 études de cas, 1 départ)
  // et réserve de cartes de soupape dynamiquement insérées si besoin
  const fondamentaux = shuffleArray(allCards.filter(c => c.tier === 'fondamental')).slice(0, 8);
  const auteurs = shuffleArray(allCards.filter(c => c.tier === 'auteur')).slice(0, 8);
  const etudes = shuffleArray(allCards.filter(c => c.tier === 'etude_de_cas')).slice(0, 8);
  const soupapes = shuffleArray(allCards.filter(c => c.tier === 'soupape')).slice(0, 4);

  // Mélange progressif
  const combined: Card[] = [];
  for (let i = 0; i < 8; i++) {
    combined.push(fondamentaux[i]);
    combined.push(auteurs[i]);
    combined.push(etudes[i]);
    if (i % 2 === 1 && soupapes.length > 0) {
      const soupapeCard = soupapes.pop();
      if (soupapeCard) combined.push(soupapeCard);
    }
  }

  const finalDeck = combined.slice(0, 25);
  return { deck: finalDeck, targetTurns: 25 };
}

/**
 * Calcule les nouvelles jauges après application d'un choix
 */
export function calculateNewGauges(
  currentGauges: Record<GaugeId, number>,
  effects: Record<GaugeId, number>
): Record<GaugeId, number> {
  const updated: Record<GaugeId, number> = { ...currentGauges };
  (Object.keys(currentGauges) as GaugeId[]).forEach((gaugeId) => {
    const diff = effects[gaugeId] || 0;
    const nextVal = updated[gaugeId] + diff;
    // Bornage entre 0 et 100
    updated[gaugeId] = Math.max(0, Math.min(100, nextVal));
  });
  return updated;
}

/**
 * Vérifie si une jauge a atteint 0 ou 100 (défaite)
 */
export function checkGameOver(gauges: Record<GaugeId, number>): GameOverInfo | null {
  for (const key of Object.keys(gauges) as GaugeId[]) {
    const val = gauges[key];
    if (val <= 0) {
      return GAMEOVER_REASONS[key].too_low;
    }
    if (val >= 100) {
      return GAMEOVER_REASONS[key].too_high;
    }
  }
  return null;
}

/**
 * Détecte si des jauges sont en danger (< 20 ou > 80)
 */
export function getCriticalGauges(gauges: Record<GaugeId, number>): GaugeId[] {
  return (Object.keys(gauges) as GaugeId[]).filter((id) => gauges[id] <= 20 || gauges[id] >= 80);
}

/**
 * Trouve une carte de soupape adaptée pour soulager une jauge critique
 */
export function findEmergencySoupapeCard(criticalGauge: GaugeId, usedCardIds: Set<string>): Card | null {
  const soupapeCards = allCards.filter(c => c.tier === 'soupape' && !usedCardIds.has(c.id));
  if (soupapeCards.length === 0) return null;

  // Préférer une carte dont un des choix redresse la jauge
  const matched = soupapeCards.find(c => {
    const leftEffect = c.left.effects[criticalGauge] || 0;
    const rightEffect = c.right.effects[criticalGauge] || 0;
    return Math.abs(leftEffect) >= 10 || Math.abs(rightEffect) >= 10;
  });

  return matched || soupapeCards[0];
}

/**
 * Helper libellé du tier
 */
export function getTierBadge(tier: CardTier): { label: string; icon: string; className: string } {
  switch (tier) {
    case 'fondamental':
      return { label: 'Axe Fondamental', icon: '🏛️', className: 'tier-fondamental' };
    case 'auteur':
      return { label: 'Pensée & Auteur', icon: '✍️', className: 'tier-auteur' };
    case 'etude_de_cas':
      return { label: 'Étude de Cas', icon: '🌍', className: 'tier-etude' };
    case 'soupape':
      return { label: 'Alerte & Équilibre', icon: '⚖️', className: 'tier-soupape' };
  }
}
