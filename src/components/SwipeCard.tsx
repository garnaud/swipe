import React, { useState, useRef, useEffect, useCallback } from 'react';
import { BookOpen, User, ArrowLeft, ArrowRight } from 'lucide-react';
import type { Card, GaugeId } from '../types/game';
import { getTierBadge } from '../utils/gameLogic';
import { soundManager } from '../utils/audio';

interface SwipeCardProps {
  card: Card;
  onSwipe: (direction: 'left' | 'right') => void;
  onPreviewChange: (effects: Record<GaugeId, number> | null) => void;
  onOpenPedagogy: (card: Card) => void;
  isTopCard: boolean;
  style?: React.CSSProperties;
}

export const SwipeCard: React.FC<SwipeCardProps> = ({
  card,
  onSwipe,
  onPreviewChange,
  onOpenPedagogy,
  isTopCard,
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

  const [isAnimatingOut, setIsAnimatingOut] = useState<'left' | 'right' | null>(null);

  const deltaX = dragState.isDragging ? dragState.currentX - dragState.startX : 0;
  const deltaY = dragState.isDragging ? (dragState.currentY - dragState.startY) * 0.3 : 0;
  const rotation = deltaX * 0.08;
  const SWIPE_THRESHOLD = 90;

  // Mise à jour de la prévisualisation des jauges selon la direction de glissement
  useEffect(() => {
    if (!isTopCard) return;

    if (deltaX < -30) {
      onPreviewChange(card.left.effects);
    } else if (deltaX > 30) {
      onPreviewChange(card.right.effects);
    } else {
      onPreviewChange(null);
    }
  }, [deltaX, isTopCard, card, onPreviewChange]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isTopCard || isAnimatingOut) return;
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
    if (!dragState.isDragging || !isTopCard) return;
    setDragState((prev) => ({
      ...prev,
      currentX: e.clientX,
      currentY: e.clientY
    }));
  };

  const executeSwipe = useCallback(
    (direction: 'left' | 'right') => {
      setIsAnimatingOut(direction);
      soundManager.playCardSwipe(direction);
      onPreviewChange(null);
      setTimeout(() => {
        onSwipe(direction);
        setIsAnimatingOut(null);
        setDragState({
          isDragging: false,
          startX: 0,
          startY: 0,
          currentX: 0,
          currentY: 0
        });
      }, 240);
    },
    [onSwipe, onPreviewChange]
  );

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragState.isDragging || !isTopCard) return;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignorer si la capture est déjà libérée
    }

    if (deltaX < -SWIPE_THRESHOLD) {
      executeSwipe('left');
    } else if (deltaX > SWIPE_THRESHOLD) {
      executeSwipe('right');
    } else {
      // Retour fluide au centre
      setDragState((prev) => ({
        ...prev,
        isDragging: false,
        currentX: prev.startX,
        currentY: prev.startY
      }));
      onPreviewChange(null);
    }
  };

  const tierBadge = getTierBadge(card.tier);

  // Choix gauche / droite actif
  const showLeftOverlay = isAnimatingOut === 'left' || (!isAnimatingOut && deltaX < -25);
  const showRightOverlay = isAnimatingOut === 'right' || (!isAnimatingOut && deltaX > 25);
  const leftOpacity = isAnimatingOut === 'left' ? 1 : Math.min(1, Math.abs(deltaX) / SWIPE_THRESHOLD);
  const rightOpacity = isAnimatingOut === 'right' ? 1 : Math.min(1, Math.abs(deltaX) / SWIPE_THRESHOLD);

  let transform = `translate3d(0, 0, 0)`;
  let transition = 'transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)';

  if (isAnimatingOut === 'left') {
    transform = `translate3d(-140%, 20px, 0) rotate(-28deg)`;
    transition = 'transform 0.25s ease-out, opacity 0.25s ease-out';
  } else if (isAnimatingOut === 'right') {
    transform = `translate3d(140%, 20px, 0) rotate(28deg)`;
    transition = 'transform 0.25s ease-out, opacity 0.25s ease-out';
  } else if (dragState.isDragging) {
    transform = `translate3d(${deltaX}px, ${deltaY}px, 0) rotate(${rotation}deg)`;
    transition = 'none';
  }

  return (
    <div
      ref={cardRef}
      className={`swipe-card-wrapper ${isTopCard ? 'is-top' : 'is-under'} ${card.tier === 'soupape' ? 'is-soupape' : ''}`}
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
      <div className="swipe-card-inner">
        {/* En-tête de la carte */}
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

        {/* Avatar & Identité de l'orateur */}
        <div className="speaker-section">
          <div className="speaker-avatar">
            <User size={28} className="speaker-avatar-icon" />
          </div>
          <div className="speaker-meta">
            <h3 className="speaker-name">{card.speaker}</h3>
            <span className="speaker-jalon">{card.pedagogy.jalon_programme}</span>
          </div>
        </div>

        {/* Le dilemme / prompt */}
        <div className="prompt-container">
          <p className="prompt-text">« {card.prompt} »</p>
        </div>

        {/* Badges de notions du programme en bas de carte */}
        <div className="card-notions-list">
          {card.pedagogy.notions.slice(0, 3).map((notion, idx) => (
            <span key={idx} className="notion-chip">
              {notion}
            </span>
          ))}
        </div>

        {/* Overlays de décision lors du glissement */}
        {isTopCard && (
          <>
            <div
              className="decision-badge badge-left"
              style={{
                opacity: showLeftOverlay ? leftOpacity : 0,
                transform: `scale(${showLeftOverlay ? 0.95 + leftOpacity * 0.05 : 0.85})`
              }}
            >
              <div className="badge-content">
                <ArrowLeft size={16} />
                <span className="badge-text">{card.left.label}</span>
              </div>
            </div>

            <div
              className="decision-badge badge-right"
              style={{
                opacity: showRightOverlay ? rightOpacity : 0,
                transform: `scale(${showRightOverlay ? 0.95 + rightOpacity * 0.05 : 0.85})`
              }}
            >
              <div className="badge-content">
                <span className="badge-text">{card.right.label}</span>
                <ArrowRight size={16} />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Boutons d'action rapides au clic sous la carte pour accessibilité */}
      {isTopCard && (
        <div className="quick-actions-bar" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="quick-action-btn btn-left"
            onClick={() => executeSwipe('left')}
            onMouseEnter={() => onPreviewChange(card.left.effects)}
            onMouseLeave={() => onPreviewChange(null)}
            title="Glisser à gauche (Option A)"
          >
            <ArrowLeft size={16} />
            <span className="action-label">{card.left.label}</span>
          </button>

          <button
            type="button"
            className="quick-action-btn btn-right"
            onClick={() => executeSwipe('right')}
            onMouseEnter={() => onPreviewChange(card.right.effects)}
            onMouseLeave={() => onPreviewChange(null)}
            title="Glisser à droite (Option B)"
          >
            <span className="action-label">{card.right.label}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};
