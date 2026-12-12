import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Card, GaugeId } from '../types/game';

interface CenterChoiceOverlayProps {
  card: Card | null;
  direction: 'left' | 'right' | null;
}

const GAUGE_SHORT_NAMES: Record<GaugeId, string> = {
  souverainete: 'Souveraineté',
  cooperation: 'Coopération',
  cohesion: 'Cohésion',
  durabilite: 'Ressources'
};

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

        <div className="center-choice-effects-row">
          {(Object.keys(choice.effects) as GaugeId[])
            .filter((id) => choice.effects[id] !== 0)
            .map((id) => {
              const val = choice.effects[id];
              const isPos = val > 0;
              return (
                <span
                  key={id}
                  className={`effect-chip ${isPos ? 'chip-positive' : 'chip-negative'}`}
                >
                  {isPos ? `+${val}` : `${val}`} {GAUGE_SHORT_NAMES[id]}
                </span>
              );
            })}
        </div>
      </div>
    </div>
  );
};
