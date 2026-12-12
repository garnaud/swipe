import React, { useState, useEffect, useCallback } from 'react';
import { Smartphone, Compass } from 'lucide-react';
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
import { CenterChoiceOverlay } from './components/CenterChoiceOverlay';
import { PedagogyModal } from './components/PedagogyModal';
import { GameOverModal } from './components/GameOverModal';
import { VictoryModal } from './components/VictoryModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ModeSelector } from './components/ModeSelector';
import { PwaInstallModal } from './components/PwaInstallModal';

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

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const App: React.FC = () => {
  const [mode, setMode] = useState<GameMode>('bac_challenge');
  const [deck, setDeck] = useState<Card[]>(() => buildDeckForMode('bac_challenge').deck);
  const [targetTurns, setTargetTurns] = useState<number>(() => buildDeckForMode('bac_challenge').targetTurns);
  const [currentCardIndex, setCurrentCardIndex] = useState<number>(0);
  const [gauges, setGauges] = useState<Record<GaugeId, number>>(INITIAL_GAUGES);
  
  // Direction active lors du glissement (pour l'overlay central fixe et les jauges)
  const [activeDragDirection, setActiveDragDirection] = useState<'left' | 'right' | null>(null);

  // Phase d'explication pédagogique après avoir répondu
  const [isExplaining, setIsExplaining] = useState<boolean>(false);
  const [explainedChoice, setExplainedChoice] = useState<{
    direction: 'left' | 'right';
    label: string;
    feedback: string;
    effects: Record<GaugeId, number>;
  } | null>(null);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [gameOverInfo, setGameOverInfo] = useState<GameOverInfo | null>(null);
  const [isVictory, setIsVictory] = useState<boolean>(false);

  const [selectedPedagogyCard, setSelectedPedagogyCard] = useState<Card | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isModeSelectorOpen, setIsModeSelectorOpen] = useState<boolean>(false);
  const [isPwaModalOpen, setIsPwaModalOpen] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundManager.getIsMuted());

  // Capture de l'événement natif d'installation PWA
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const triggerNativePrompt = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  // Réinitialisation d'une nouvelle partie
  const startNewGame = useCallback((targetMode: GameMode = mode) => {
    const { deck: newDeck, targetTurns: turns } = buildDeckForMode(targetMode);
    setMode(targetMode);
    setDeck(newDeck);
    setTargetTurns(turns);
    setCurrentCardIndex(0);
    setGauges({ ...INITIAL_GAUGES });
    setActiveDragDirection(null);
    setIsExplaining(false);
    setExplainedChoice(null);
    setHistory([]);
    setIsGameOver(false);
    setGameOverInfo(null);
    setIsVictory(false);
    setSelectedPedagogyCard(null);
  }, [mode]);

  // Étape 1 : Enregistrement du choix et passage en phase d'explication
  const handleSwipe = useCallback(
    (direction: 'left' | 'right') => {
      const currentCard = deck[currentCardIndex];
      if (!currentCard || isGameOver || isVictory || isExplaining) return;

      const choice = direction === 'left' ? currentCard.left : currentCard.right;
      const nextGauges = calculateNewGauges(gauges, choice.effects);
      const nextTurnCount = history.length + 1;

      // Enregistrer dans l'historique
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

      // Mettre à jour les jauges
      setGauges(nextGauges);

      // Ouvrir la phase d'explication détaillée sur la carte
      setExplainedChoice({
        direction,
        label: choice.label,
        feedback: choice.feedback,
        effects: choice.effects
      });
      setIsExplaining(true);
      setActiveDragDirection(null);

      // Son d'alerte si une jauge entre en zone critique
      const criticalGauges = getCriticalGauges(nextGauges);
      if (criticalGauges.length > 0) {
        soundManager.playGaugeWarning();
      }
    },
    [deck, currentCardIndex, gauges, history, isGameOver, isVictory, isExplaining]
  );

  // Étape 2 : Clic pour passer à la question suivante après avoir lu l'explication
  const handleContinueNext = useCallback(() => {
    if (!isExplaining) return;

    // Vérifier si défaite après ce choix
    const overInfo = checkGameOver(gauges);
    if (overInfo) {
      setIsExplaining(false);
      setExplainedChoice(null);
      setIsGameOver(true);
      setGameOverInfo(overInfo);
      soundManager.playGameOver();
      return;
    }

    // Vérifier si victoire
    if (history.length >= targetTurns) {
      setIsExplaining(false);
      setExplainedChoice(null);
      setIsVictory(true);
      return;
    }

    // Gestion des cartes soupapes d'urgence
    const criticalGauges = getCriticalGauges(gauges);
    const updatedDeck = [...deck];
    if (criticalGauges.length > 0 && mode === 'bac_challenge') {
      const nextCard = deck[currentCardIndex + 1];
      if (nextCard && nextCard.tier !== 'soupape') {
        const usedIds = new Set(history.map((h) => h.card.id));
        const reliefCard = findEmergencySoupapeCard(criticalGauges[0], usedIds);
        if (reliefCard) {
          updatedDeck.splice(currentCardIndex + 1, 0, reliefCard);
          setDeck(updatedDeck);
        }
      }
    }

    // Passer à la carte suivante
    setIsExplaining(false);
    setExplainedChoice(null);
    setCurrentCardIndex((prev) => prev + 1);
  }, [isExplaining, gauges, history, targetTurns, mode, deck, currentCardIndex]);

  // Mise à jour de la direction active lors du drag
  const handlePreviewDirectionChange = useCallback((direction: 'left' | 'right' | null) => {
    setActiveDragDirection(direction);
  }, []);

  // Effets prévisualisés sur les jauges
  const currentCard = deck[currentCardIndex];
  const previewEffects =
    activeDragDirection && currentCard
      ? activeDragDirection === 'left'
        ? currentCard.left.effects
        : currentCard.right.effects
      : null;

  // Gestion des raccourcis clavier
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (e.key === 'Escape') {
        setSelectedPedagogyCard(null);
        setIsHistoryOpen(false);
        setIsModeSelectorOpen(false);
        setIsPwaModalOpen(false);
        return;
      }

      // Si une modale est ouverte, ne rien faire
      if (selectedPedagogyCard || isHistoryOpen || isModeSelectorOpen || isPwaModalOpen || isGameOver || isVictory) {
        return;
      }

      // Si on est en mode explication, n'importe quelle touche passe à la suite
      if (isExplaining) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          handleContinueNext();
        }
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
        if (currentCard) {
          setSelectedPedagogyCard(currentCard);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSwipe, handleContinueNext, currentCard, selectedPedagogyCard, isHistoryOpen, isModeSelectorOpen, isPwaModalOpen, isGameOver, isVictory, isExplaining]);

  const toggleSound = () => {
    const nextMuted = soundManager.toggleMute();
    setIsMuted(nextMuted);
  };

  return (
    <div className="game-app-container">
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

        {/* Pile de cartes swipeables */}
        <div className="game-arena">
          <CardStack
            cards={deck}
            currentIndex={currentCardIndex}
            isExplaining={isExplaining}
            explainedChoice={explainedChoice}
            onSwipe={handleSwipe}
            onContinueNext={handleContinueNext}
            onPreviewDirectionChange={handlePreviewDirectionChange}
            onOpenPedagogy={(card) => setSelectedPedagogyCard(card)}
          />

          {/* Overlay de choix au centre, STATIONNAIRE, visible pendant le swipe */}
          <CenterChoiceOverlay
            card={currentCard}
            direction={activeDragDirection}
          />
        </div>

        {/* Barre de pied de page avec mode, installation PWA et raccourcis */}
        <footer className="game-footer">
          <button
            type="button"
            className="footer-btn footer-btn-mode"
            onClick={() => setIsModeSelectorOpen(true)}
            title="Changer de mode d'entraînement"
          >
            <Compass size={16} />
            <span className="footer-btn-text">{MODE_LABELS[mode]}</span>
          </button>

          <button
            type="button"
            className="footer-btn footer-btn-pwa"
            onClick={() => setIsPwaModalOpen(true)}
            title="Installer l'application sur smartphone"
          >
            <Smartphone size={16} />
            <span className="footer-btn-text">Installer l'app</span>
          </button>

          <div className="keyboard-hints">
            <span className="kbd-hint">
              <kbd>←</kbd> A
            </span>
            <span className="kbd-hint">
              <kbd>→</kbd> B
            </span>
            <span className="kbd-hint">
              <kbd>Espace</kbd> Fiche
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

      {/* Modale d'aide à l'installation PWA */}
      <PwaInstallModal
        isOpen={isPwaModalOpen}
        onClose={() => setIsPwaModalOpen(false)}
        canPromptNative={!!deferredPrompt}
        onTriggerNativePrompt={triggerNativePrompt}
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
