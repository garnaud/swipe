import React, { useState, useEffect, useCallback } from 'react';
import type { Card, GameMode, GameOverInfo, GaugeId, HistoryEntry } from './types/game';
import {
  buildDeckForMode,
  calculateNewGauges,
  checkGameOver,
  findEmergencySoupapeCard,
  getCriticalGauges
} from './utils/gameLogic';
import { soundManager } from './utils/audio';

import { GaugesHeader } from './components/GaugesHeader';
import { CardStack } from './components/CardStack';
import { FeedbackBanner } from './components/FeedbackBanner';
import { PedagogyModal } from './components/PedagogyModal';
import { GameOverModal } from './components/GameOverModal';
import { VictoryModal } from './components/VictoryModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ModeSelector } from './components/ModeSelector';

import './App.css';

const INITIAL_GAUGES: Record<GaugeId, number> = {
  souverainete: 50,
  cooperation: 50,
  cohesion: 50,
  durabilite: 50
};

const MODE_LABELS: Record<GameMode, string> = {
  bac_challenge: 'Défi Bac (25 cartes)',
  tier_auteur: 'Focus Penseurs',
  tier_fondamental: 'Focus Fondamentaux',
  tier_etude_de_cas: 'Focus Études de Cas',
  full_deck: 'Grand Chelem (100 cartes)'
};

export const App: React.FC = () => {
  const [mode, setMode] = useState<GameMode>('bac_challenge');
  const [deck, setDeck] = useState<Card[]>(() => buildDeckForMode('bac_challenge').deck);
  const [targetTurns, setTargetTurns] = useState<number>(() => buildDeckForMode('bac_challenge').targetTurns);
  const [currentCardIndex, setCurrentCardIndex] = useState<number>(0);
  const [gauges, setGauges] = useState<Record<GaugeId, number>>(INITIAL_GAUGES);
  const [previewEffects, setPreviewEffects] = useState<Record<GaugeId, number> | null>(null);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastFeedback, setLastFeedback] = useState<{
    speaker: string;
    choiceLabel: string;
    feedback: string;
    effects: Record<GaugeId, number>;
  } | null>(null);

  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [gameOverInfo, setGameOverInfo] = useState<GameOverInfo | null>(null);
  const [isVictory, setIsVictory] = useState<boolean>(false);

  const [selectedPedagogyCard, setSelectedPedagogyCard] = useState<Card | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isModeSelectorOpen, setIsModeSelectorOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundManager.getIsMuted());

  // Réinitialisation d'une nouvelle partie
  const startNewGame = useCallback((targetMode: GameMode = mode) => {
    const { deck: newDeck, targetTurns: turns } = buildDeckForMode(targetMode);
    setMode(targetMode);
    setDeck(newDeck);
    setTargetTurns(turns);
    setCurrentCardIndex(0);
    setGauges({ ...INITIAL_GAUGES });
    setPreviewEffects(null);
    setHistory([]);
    setLastFeedback(null);
    setIsGameOver(false);
    setGameOverInfo(null);
    setIsVictory(false);
    setSelectedPedagogyCard(null);
  }, [mode]);

  // Traitement d'un choix (gauche ou droite)
  const handleSwipe = useCallback(
    (direction: 'left' | 'right') => {
      const currentCard = deck[currentCardIndex];
      if (!currentCard || isGameOver || isVictory) return;

      const choice = direction === 'left' ? currentCard.left : currentCard.right;
      const nextGauges = calculateNewGauges(gauges, choice.effects);
      const nextTurnCount = history.length + 1;

      // Enregistrer l'historique
      const newEntry: HistoryEntry = {
        card: currentCard,
        choice: direction,
        choiceLabel: choice.label,
        feedback: choice.feedback,
        effects: choice.effects,
        previousGauges: { ...gauges },
        newGauges: { ...nextGauges },
        turn: nextTurnCount
      };
      setHistory((prev) => [newEntry, ...prev]);

      setLastFeedback({
        speaker: currentCard.speaker,
        choiceLabel: choice.label,
        feedback: choice.feedback,
        effects: choice.effects
      });

      setGauges(nextGauges);

      // Vérifier condition de défaite
      const overInfo = checkGameOver(nextGauges);
      if (overInfo) {
        setIsGameOver(true);
        setGameOverInfo(overInfo);
        soundManager.playGameOver();
        return;
      }

      // Vérifier son d'alerte si une jauge est en danger
      const criticalGauges = getCriticalGauges(nextGauges);
      if (criticalGauges.length > 0) {
        soundManager.playGaugeWarning();
      }

      // Vérifier victoire
      if (nextTurnCount >= targetTurns) {
        setIsVictory(true);
        return;
      }

      // Si une jauge est critique et que nous sommes en mode bac_challenge,
      // insérer intelligemment une carte de soupape de secours
      let updatedDeck = [...deck];
      if (criticalGauges.length > 0 && mode === 'bac_challenge') {
        const nextCard = deck[currentCardIndex + 1];
        if (nextCard && nextCard.tier !== 'soupape') {
          const usedIds = new Set(history.map((h) => h.card.id).concat(currentCard.id));
          const reliefCard = findEmergencySoupapeCard(criticalGauges[0], usedIds);
          if (reliefCard) {
            updatedDeck.splice(currentCardIndex + 1, 0, reliefCard);
            setDeck(updatedDeck);
          }
        }
      }

      // Passer à la carte suivante
      setCurrentCardIndex((prev) => prev + 1);
    },
    [deck, currentCardIndex, gauges, history, isGameOver, isVictory, targetTurns, mode]
  );

  // Gestion des raccourcis clavier
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ne pas intercepter si un input ou textarea est actif
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (e.key === 'Escape') {
        setSelectedPedagogyCard(null);
        setIsHistoryOpen(false);
        setIsModeSelectorOpen(false);
        return;
      }

      // Si une modale est ouverte, ne pas swiper les cartes
      if (selectedPedagogyCard || isHistoryOpen || isModeSelectorOpen || isGameOver || isVictory) {
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleSwipe('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleSwipe('right');
      } else if (e.key === ' ' || e.key === 'h' || e.key === 'b') {
        e.preventDefault();
        const currentCard = deck[currentCardIndex];
        if (currentCard) {
          setSelectedPedagogyCard(currentCard);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSwipe, deck, currentCardIndex, selectedPedagogyCard, isHistoryOpen, isModeSelectorOpen, isGameOver, isVictory]);

  const toggleSound = () => {
    const nextMuted = soundManager.toggleMute();
    setIsMuted(nextMuted);
  };

  return (
    <div className="game-app-container">
      {/* Conteneur principal mobile-friendly */}
      <main className="game-card-screen">
        {/* En-tête des 4 jauges */}
        <GaugesHeader
          gauges={gauges}
          previewEffects={previewEffects}
          turnCount={history.length}
          targetTurns={targetTurns}
          isMuted={isMuted}
          onToggleMute={toggleSound}
          onOpenHistory={() => setIsHistoryOpen(true)}
          activeModeLabel={MODE_LABELS[mode]}
        />

        {/* Bannière de retour historique sur la décision précédente */}
        <FeedbackBanner
          feedback={lastFeedback}
          onDismiss={() => setLastFeedback(null)}
        />

        {/* Pile de cartes swipeables */}
        <div className="game-arena">
          <CardStack
            cards={deck}
            currentIndex={currentCardIndex}
            onSwipe={handleSwipe}
            onPreviewChange={setPreviewEffects}
            onOpenPedagogy={(card) => setSelectedPedagogyCard(card)}
          />
        </div>

        {/* Barre de pied de page avec raccourcis et sélecteur de mode */}
        <footer className="game-footer">
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => setIsModeSelectorOpen(true)}
          >
            Changer de mode ({MODE_LABELS[mode]})
          </button>
          <div className="keyboard-hints">
            <span className="kbd-hint">
              <kbd>←</kbd> Gauche
            </span>
            <span className="kbd-hint">
              <kbd>→</kbd> Droite
            </span>
            <span className="kbd-hint">
              <kbd>Espace</kbd> Fiche Bac
            </span>
          </div>
        </footer>
      </main>

      {/* Modale Fiche Bac Notionnelle */}
      <PedagogyModal
        card={selectedPedagogyCard}
        onClose={() => setSelectedPedagogyCard(null)}
      />

      {/* Tiroir Historique & Fiches passées */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onOpenCardPedagogy={(entry) => setSelectedPedagogyCard(entry.card)}
      />

      {/* Sélecteur de mode de jeu */}
      <ModeSelector
        isOpen={isModeSelectorOpen}
        onClose={() => setIsModeSelectorOpen(false)}
        currentMode={mode}
        onSelectMode={(newMode) => startNewGame(newMode)}
      />

      {/* Modale de défaite (Rupture d'équilibre géopolitique) */}
      {isGameOver && (
        <GameOverModal
          info={gameOverInfo}
          turnCount={history.length}
          targetTurns={targetTurns}
          onRestart={() => startNewGame()}
          onChangeMode={() => {
            setIsGameOver(false);
            setIsModeSelectorOpen(true);
          }}
          onOpenHistory={() => {
            setIsGameOver(false);
            setIsHistoryOpen(true);
          }}
        />
      )}

      {/* Modale de victoire (Bac HGGSP réussi) */}
      {isVictory && (
        <VictoryModal
          turnCount={history.length}
          gauges={gauges}
          modeLabel={MODE_LABELS[mode]}
          onRestart={() => startNewGame()}
          onChangeMode={() => {
            setIsVictory(false);
            setIsModeSelectorOpen(true);
          }}
          onOpenHistory={() => {
            setIsVictory(false);
            setIsHistoryOpen(true);
          }}
        />
      )}
    </div>
  );
};

export default App;
