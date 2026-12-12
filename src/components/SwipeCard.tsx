import React, { useState, useRef, useEffect, useCallback } from 'react';
import { BookOpen, User, ArrowLeft, ArrowRight, Sparkles, ChevronRight } from 'lucide-react';
import type { Card, GaugeId } from '../types/game';
import { getTierBadge } from '../utils/gameLogic';
import { soundManager } from '../utils/audio';

interface SwipeCardProps {
  card: Card;
  onSwipe: (direction: 'left' | 'right') => void;
  onPreviewDirectionChange: (direction: 'left' | 'right' | null) => void;
  onOpenPedagogy: (card: Card) => void;
  isTopCard: boolean;
  isExplaining?: boolean;
  explainedChoice?: {
    direction: 'left' | 'right';
    label: string;
    feedback: string;
    effects: Record<GaugeId, number>;
  } | null;
  onContinueNext?: () => void;
  style?: React.CSSProperties;
}

const GAUGE_SHORT_NAMES: Record<GaugeId, string> = {
  souverainete: 'Souveraineté',
  cooperation: 'Coopération',
  cohesion: 'Cohésion',
  durabilite: 'Ressources'
};

export const SwipeCard: React.FC<SwipeCardProps> = ({
  card,
  onSwipe,
  onPreviewDirectionChange,
  onOpenPedagogy,
  isTopCard,
  isExplaining = false,
  explainedChoice = null,
  onContinueNext,
  style
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  }>({
    isDragging: false,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0
  });

  const deltaX = dragState.isDragging ? dragState.currentX - dragState.startX : 0;
  const deltaY = dragState.isDragging ? (dragState.currentY - dragState.startY) * 0.25 : 0;
  const rotation = deltaX * 0.07;
  const SWIPE_THRESHOLD = 80;

  // Signaler la direction active pour l'overlay central fixe
  useEffect(() => {
    if (!isTopCard || isExplaining) {
      onPreviewDirectionChange(null);
      return;
    }

    if (deltaX < -25) {
      onPreviewDirectionChange('left');
    } else if (deltaX > 25) {
      onPreviewDirectionChange('right');
    } else {
      onPreviewDirectionChange(null);
    }
  }, [deltaX, isTopCard, isExplaining, onPreviewDirectionChange]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isTopCard) return;
    if (isExplaining) {
      // En mode explication, le clic passe immédiatement à la suite
      onContinueNext?.();
      return;
    }
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    soundManager.playCardMove();
    setDragState({
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState.isDragging || !isTopCard || isExplaining) return;
    setDragState((prev) => ({
      ...prev,
      currentX: e.clientX,
      currentY: e.clientY
    }));
  };

  const executeSwipe = useCallback(
    (direction: 'left' | 'right') => {
      soundManager.playCardSwipe(direction);
      onPreviewDirectionChange(null);
      setDragState({
        isDragging: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0
      });
      onSwipe(direction);
    },
    [onSwipe, onPreviewDirectionChange]
  );

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isExplaining) {
      onContinueNext?.();
      return;
    }
    if (!dragState.isDragging || !isTopCard) return;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignorer si libéré
    }

    if (deltaX < -SWIPE_THRESHOLD) {
      executeSwipe('left');
    } else if (deltaX > SWIPE_THRESHOLD) {
      executeSwipe('right');
    } else {
      // Retour au centre
      setDragState((prev) => ({
        ...prev,
        isDragging: false,
        currentX: prev.startX,
        currentY: prev.startY
      }));
      onPreviewDirectionChange(null);
    }
  };

  const tierBadge = getTierBadge(card.tier);

  let transform = `translate3d(0, 0, 0)`;
  let transition = 'transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.2)';

  if (dragState.isDragging && !isExplaining) {
    transform = `translate3d(${deltaX}px, ${deltaY}px, 0) rotate(${rotation}deg)`;
    transition = 'none';
  }

  return (
    <div
      ref={cardRef}
      className={`swipe-card-wrapper ${isTopCard ? 'is-top' : 'is-under'} ${card.tier === 'soupape' ? 'is-soupape' : ''} ${isExplaining ? 'card-explaining' : ''}`}
      style={{
        ...style,
        transform: isTopCard ? transform : style?.transform,
        transition: isTopCard ? transition : style?.transition,
        touchAction: 'none'
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* FACE EXPLICATION (Fond distinct, affiché après avoir répondu) */}
      {isExplaining && explainedChoice ? (
        <div className="swipe-card-inner explanation-card-inner" onClick={onContinueNext}>
          <div className="card-header">
            <span className="explanation-badge">
              <Sparkles size={14} />
              <span>Conséquence Géopolitique</span>
            </span>

            <button
              type="button"
              className="memo-button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenPedagogy(card);
              }}
              title="Consulter la fiche jalon & notions"
            >
              <BookOpen size={14} />
              <span>Fiche Bac</span>
            </button>
          </div>

          <div className="explanation-decision-box">
            <span className="decision-lead">
              {explainedChoice.direction === 'left' ? '← Option Gauche' : 'Option Droite →'} :
            </span>
            <p className="decision-title">« {explainedChoice.label} »</p>
          </div>

          <div className="explanation-body-box">
            <p className="explanation-text">{explainedChoice.feedback}</p>
          </div>

          <div className="explanation-effects-summary">
            {(Object.keys(explainedChoice.effects) as GaugeId[])
              .filter((id) => explainedChoice.effects[id] !== 0)
              .map((id) => {
                const val = explainedChoice.effects[id];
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

          <div className="continue-prompt-bar">
            <span>Cliquez n'importe où pour continuer</span>
            <ChevronRight size={18} className="continue-arrow" />
          </div>
        </div>
      ) : (
        /* FACE QUESTION / DILEMME NORMALE */
        <div className="swipe-card-inner">
          <div className="card-header">
            <span className={`tier-tag ${tierBadge.className}`}>
              <span className="tier-tag-icon">{tierBadge.icon}</span>
              <span>{tierBadge.label}</span>
            </span>

            <button
              type="button"
              className="memo-button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenPedagogy(card);
              }}
              title="Consulter la fiche notion & jalon Bac"
            >
              <BookOpen size={14} />
              <span>Fiche Bac</span>
            </button>
          </div>

          <div className="speaker-section">
            <div className="speaker-avatar">
              <User size={28} className="speaker-avatar-icon" />
            </div>
            <div className="speaker-meta">
              <h3 className="speaker-name">{card.speaker}</h3>
              <span className="speaker-jalon">{card.pedagogy.jalon_programme}</span>
            </div>
          </div>

          <div className="prompt-container">
            <p className="prompt-text">« {card.prompt} »</p>
          </div>

          <div className="card-notions-list">
            {card.pedagogy.notions.slice(0, 3).map((notion, idx) => (
              <span key={idx} className="notion-chip">
                {notion}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* BOUTONS D'ACTION RAPIDE (Sous la carte en mode question) */}
      {isTopCard && !isExplaining && (
        <div className="quick-actions-bar" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="quick-action-btn btn-left"
            onClick={() => executeSwipe('left')}
            onMouseEnter={() => onPreviewDirectionChange('left')}
            onMouseLeave={() => onPreviewDirectionChange(null)}
            title="Choisir l'Option A (Gauche)"
          >
            <ArrowLeft size={16} />
            <span className="action-label">{card.left.label}</span>
          </button>

          <button
            type="button"
            className="quick-action-btn btn-right"
            onClick={() => executeSwipe('right')}
            onMouseEnter={() => onPreviewDirectionChange('right')}
            onMouseLeave={() => onPreviewDirectionChange(null)}
            title="Choisir l'Option B (Droite)"
          >
            <span className="action-label">{card.right.label}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};
