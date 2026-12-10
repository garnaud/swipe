import React from 'react';
import { Info, X } from 'lucide-react';
import type { GaugeId } from '../types/game';

interface FeedbackBannerProps {
  feedback: {
    speaker: string;
    choiceLabel: string;
    feedback: string;
    effects: Record<GaugeId, number>;
  } | null;
  onDismiss: () => void;
}

const GAUGE_SHORT_NAMES: Record<GaugeId, string> = {
  souverainete: 'Souveraineté',
  cooperation: 'Coopération',
  cohesion: 'Cohésion',
  durabilite: 'Ressources'
};

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({ feedback, onDismiss }) => {
  if (!feedback) return null;

  return (
    <div className="feedback-toast" role="status">
      <div className="feedback-toast-header">
        <div className="feedback-speaker-tag">
          <Info size={14} className="feedback-info-icon" />
          <span className="feedback-choice-label">
            « {feedback.choiceLabel} »
          </span>
        </div>
        <button
          type="button"
          className="feedback-dismiss-btn"
          onClick={onDismiss}
          aria-label="Masquer la notification"
        >
          <X size={14} />
        </button>
      </div>

      <p className="feedback-text">{feedback.feedback}</p>

      <div className="feedback-effects-row">
        {(Object.keys(feedback.effects) as GaugeId[])
          .filter((id) => feedback.effects[id] !== 0)
          .map((id) => {
            const val = feedback.effects[id];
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
  );
};
