import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Card } from '../types/game';

interface CenterChoiceOverlayProps {
  card: Card | null;
  direction: 'left' | 'right' | null;
}

export const CenterChoiceOverlay: React.FC<CenterChoiceOverlayProps> = ({ card, direction }) => {
  if (!card || !direction) return null;

  const choice = direction === 'left' ? card.left : card.right;
  const isLeft = direction === 'left';

  return (
    <div className="center-choice-overlay-container" aria-live="polite">
      <div className={`center-choice-card choice-${direction}`}>
        <div className="center-choice-header">
          {isLeft ? (
            <>
              <ArrowLeft size={20} className="choice-header-arrow" />
              <span className="choice-header-tag">Option A (Gauche)</span>
            </>
          ) : (
            <>
              <span className="choice-header-tag">Option B (Droite)</span>
              <ArrowRight size={20} className="choice-header-arrow" />
            </>
          )}
        </div>

        <p className="center-choice-text">{choice.label}</p>
      </div>
    </div>
  );
};
