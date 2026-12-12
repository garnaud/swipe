import { describe, it, expect } from 'vitest';
import {
  allCards,
  buildDeckForMode,
  calculateNewGauges,
  checkGameOver,
  findEmergencySoupapeCard,
  getCriticalGauges,
  getTierBadge
} from '../engine/gameEngine';
import type { GaugeId } from '../types/game';

describe('Vérification du dataset de cartes HGGSP', () => {
  it('doit charger exactement 100 cartes valides', () => {
    expect(allCards).toHaveLength(100);
  });

  it('chaque carte doit posséder un prompt, un speaker, une pédagogie et deux choix avec feedbacks', () => {
    for (const card of allCards) {
      expect(card.id).toBeDefined();
      expect(card.prompt.length).toBeGreaterThan(10);
      expect(card.speaker.length).toBeGreaterThan(2);
      expect(card.pedagogy.jalon_programme).toBeDefined();
      expect(card.pedagogy.notions.length).toBeGreaterThan(0);
      expect(card.pedagogy.a_retenir_copie.length).toBeGreaterThan(15);
      expect(card.left.label.length).toBeGreaterThan(3);
      expect(card.left.feedback.length).toBeGreaterThan(10);
      expect(card.right.label.length).toBeGreaterThan(3);
      expect(card.right.feedback.length).toBeGreaterThan(10);
    }
  });

  it('doit contenir 25 cartes pour chaque tier', () => {
    const fondamentaux = allCards.filter(c => c.tier === 'fondamental');
    const auteurs = allCards.filter(c => c.tier === 'auteur');
    const etudes = allCards.filter(c => c.tier === 'etude_de_cas');
    const soupapes = allCards.filter(c => c.tier === 'soupape');

    expect(fondamentaux).toHaveLength(25);
    expect(auteurs).toHaveLength(25);
    expect(etudes).toHaveLength(25);
    expect(soupapes).toHaveLength(25);
  });
});

describe('Moteur de calcul des jauges', () => {
  const initialGauges: Record<GaugeId, number> = {
    souverainete: 50,
    cooperation: 50,
    cohesion: 50,
    durabilite: 50
  };

  it('applique correctement les deltas positifs et négatifs', () => {
    const effects = {
      souverainete: 10,
      cooperation: -15,
      cohesion: 5,
      durabilite: 0
    };

    const next = calculateNewGauges(initialGauges, effects);
    expect(next.souverainete).toBe(60);
    expect(next.cooperation).toBe(35);
    expect(next.cohesion).toBe(55);
    expect(next.durabilite).toBe(50);
  });

  it('borne strictement les valeurs entre 0 et 100', () => {
    const extremeEffects = {
      souverainete: 80,
      cooperation: -90,
      cohesion: 200,
      durabilite: -300
    };

    const next = calculateNewGauges(initialGauges, extremeEffects);
    expect(next.souverainete).toBe(100);
    expect(next.cooperation).toBe(0);
    expect(next.cohesion).toBe(100);
    expect(next.durabilite).toBe(0);
  });
});

describe('Conditions de fin de partie (Game Over)', () => {
  it('ne déclenche pas de game over si les jauges sont entre 1 et 99', () => {
    const safeGauges: Record<GaugeId, number> = {
      souverainete: 50,
      cooperation: 20,
      cohesion: 80,
      durabilite: 15
    };
    expect(checkGameOver(safeGauges)).toBeNull();
  });

  it('déclenche une défaite too_low si une jauge tombe à 0', () => {
    const zeroGauges: Record<GaugeId, number> = {
      souverainete: 0,
      cooperation: 50,
      cohesion: 50,
      durabilite: 50
    };
    const overInfo = checkGameOver(zeroGauges);
    expect(overInfo).not.toBeNull();
    expect(overInfo?.gaugeId).toBe('souverainete');
    expect(overInfo?.type).toBe('too_low');
    expect(overInfo?.title).toContain('Souveraineté');
  });

  it('déclenche une défaite too_high si une jauge atteint 100', () => {
    const maxGauges: Record<GaugeId, number> = {
      souverainete: 50,
      cooperation: 100,
      cohesion: 50,
      durabilite: 50
    };
    const overInfo = checkGameOver(maxGauges);
    expect(overInfo).not.toBeNull();
    expect(overInfo?.gaugeId).toBe('cooperation');
    expect(overInfo?.type).toBe('too_high');
    expect(overInfo?.title).toContain('Supranationalisme');
  });
});

describe('Détection des jauges critiques et cartes soupapes', () => {
  it('détecte correctement les jauges en zone critique (< 20 ou > 80)', () => {
    const gauges: Record<GaugeId, number> = {
      souverainete: 18,
      cooperation: 50,
      cohesion: 85,
      durabilite: 60
    };
    const criticals = getCriticalGauges(gauges);
    expect(criticals).toContain('souverainete');
    expect(criticals).toContain('cohesion');
    expect(criticals).not.toContain('cooperation');
  });

  it('trouve une carte soupape adaptée pour redresser une jauge', () => {
    const card = findEmergencySoupapeCard('souverainete', new Set());
    expect(card).not.toBeNull();
    expect(card?.tier).toBe('soupape');
  });
});

describe('Génération de deck selon le mode', () => {
  it('génère un deck de 25 cartes pour le mode bac_challenge', () => {
    const { deck, targetTurns } = buildDeckForMode('bac_challenge');
    expect(deck).toHaveLength(25);
    expect(targetTurns).toBe(25);
  });

  it('génère un deck de 100 cartes pour le mode full_deck', () => {
    const { deck, targetTurns } = buildDeckForMode('full_deck');
    expect(deck).toHaveLength(100);
    expect(targetTurns).toBe(100);
  });

  it('génère un deck uniquement composé d auteurs pour tier_auteur', () => {
    const { deck } = buildDeckForMode('tier_auteur');
    expect(deck).toHaveLength(25);
    for (const card of deck) {
      expect(card.tier).toBe('auteur');
    }
  });

  it('fournit les métadonnées et styles de badges pour chaque tier', () => {
    const tiers = ['fondamental', 'auteur', 'etude_de_cas', 'soupape'] as const;
    for (const t of tiers) {
      const badge = getTierBadge(t);
      expect(badge.label.length).toBeGreaterThan(0);
      expect(badge.icon.length).toBeGreaterThan(0);
      expect(badge.className).toContain('tier-');
    }
  });
});
