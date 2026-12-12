import React from 'react';
import type { Card, GaugeId } from '../types/game';
import { SwipeCard } from './SwipeCard';

interface CardStackProps {
  cards: Card[];
  currentIndex: number;
  onSwipe: (direction: 'left' | 'right') => void;
  onPreviewDirectionChange: (direction: 'left' | 'right' | null) => void;
  onOpenPedagogy: (card: Card) => void;
  isExplaining: boolean;
  explainedChoice: {
    direction: 'left' | 'right';
    label: string;
    feedback: string;
    effects: Record<GaugeId, number>;
  } | null;
  onContinueNext: () => void;
}

export const CardStack: React.FC<CardStackProps> = ({
  cards,
  currentIndex,
  onSwipe,
  onPreviewDirectionChange,
  onOpenPedagogy,
  isExplaining,
  explainedChoice,
  onContinueNext
}) => {
  const currentCard = cards[currentIndex];
  const nextCard = cards[currentIndex + 1];
  const thirdCard = cards[currentIndex + 2];

  if (!currentCard) {
    return (
      <div className="card-stack-empty">
        <p>Plus de cartes disponibles dans ce paquet !</p>
      </div>
    );
  }

  return (
    <div className="card-stack-container">
      {/* 3ème carte en fond */}
      {thirdCard && (
        <div
          className="swipe-card-wrapper card-back-2"
          style={{
            transform: 'translate3d(0, 16px, 0) scale(0.92)',
            zIndex: 1,
            opacity: 0.45,
            pointerEvents: 'none'
          }}
        >
          <div className="swipe-card-inner">
            <div className="card-header">
              <span className="tier-tag">Prochaine carte</span>
            </div>
            <div className="prompt-container">
              <div className="card-skeleton" />
            </div>
          </div>
        </div>
      )}

      {/* 2ème carte juste derrière */}
      {nextCard && (
        <div
          className="swipe-card-wrapper card-back-1"
          style={{
            transform: 'translate3d(0, 8px, 0) scale(0.96)',
            zIndex: 2,
            opacity: 0.85,
            pointerEvents: 'none'
          }}
        >
          <div className="swipe-card-inner">
            <div className="card-header">
              <span className="tier-tag">Carte suivante</span>
            </div>
            <div className="speaker-section">
              <div className="speaker-meta">
                <h3 className="speaker-name">{nextCard.speaker}</h3>
              </div>
            </div>
            <div className="prompt-container">
              <p className="prompt-text prompt-blurred">« {nextCard.prompt} »</p>
            </div>
          </div>
        </div>
      )}

      {/* Carte active au premier plan */}
      <SwipeCard
        key={currentCard.id}
        card={currentCard}
        isTopCard={true}
        isExplaining={isExplaining}
        explainedChoice={explainedChoice}
        onSwipe={onSwipe}
        onContinueNext={onContinueNext}
        onPreviewDirectionChange={onPreviewDirectionChange}
        onOpenPedagogy={onOpenPedagogy}
        style={{ zIndex: 10 }}
      />
    </div>
  );
};
