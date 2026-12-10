import React, { useState } from 'react';
import { X, BookOpen, Check, Copy, Tag, Compass, Sparkles } from 'lucide-react';
import type { Card } from '../types/game';
import { getTierBadge } from '../utils/gameLogic';

interface PedagogyModalProps {
  card: Card | null;
  onClose: () => void;
}

export const PedagogyModal: React.FC<PedagogyModalProps> = ({ card, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!card) return null;

  const tierBadge = getTierBadge(card.tier);

  const handleCopy = () => {
    if (card?.pedagogy?.a_retenir_copie) {
      navigator.clipboard.writeText(card.pedagogy.a_retenir_copie);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pedagogy-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="pedagogy-title"
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <span className={`tier-tag ${tierBadge.className}`}>
              <span>{tierBadge.icon}</span>
              <span>{tierBadge.label}</span>
            </span>
            <h2 id="pedagogy-title" className="modal-title">
              Fiche Révision Bac HGGSP
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Fermer la fiche"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Jalon du programme */}
          <div className="pedagogy-section">
            <div className="section-label">
              <Compass size={16} />
              <span>Jalon du programme officiel</span>
            </div>
            <p className="jalon-highlight">{card.pedagogy.jalon_programme}</p>
          </div>

          {/* Notions clés */}
          <div className="pedagogy-section">
            <div className="section-label">
              <Tag size={16} />
              <span>Notions & Concepts clés</span>
            </div>
            <div className="notions-cloud">
              {card.pedagogy.notions.map((notion, idx) => (
                <span key={idx} className="notion-badge-large">
                  {notion}
                </span>
              ))}
            </div>
          </div>

          {/* À retenir pour la copie */}
          <div className="pedagogy-section">
            <div className="section-label section-label-copie">
              <Sparkles size={16} />
              <span>À retenir pour la copie (Dissertation / Étude critique)</span>
            </div>
            <div className="copie-box">
              <p className="copie-text">{card.pedagogy.a_retenir_copie}</p>
              <button
                type="button"
                className={`copy-btn ${copied ? 'copy-success' : ''}`}
                onClick={handleCopy}
                title="Copier la formule pour vos fiches"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copié !' : 'Copier'}</span>
              </button>
            </div>
          </div>

          {/* Analyse des deux options historiques */}
          <div className="pedagogy-section">
            <div className="section-label">
              <BookOpen size={16} />
              <span>Analyse des deux approches géopolitiques</span>
            </div>
            <div className="choices-pedagogy-grid">
              <div className="choice-pedagogy-card">
                <div className="choice-pedagogy-header choice-left-hdr">
                  <span className="choice-direction-indicator">Option Gauche (A)</span>
                  <span className="choice-label-name">{card.left.label}</span>
                </div>
                <p className="choice-feedback-desc">{card.left.feedback}</p>
              </div>

              <div className="choice-pedagogy-card">
                <div className="choice-pedagogy-header choice-right-hdr">
                  <span className="choice-direction-indicator">Option Droite (B)</span>
                  <span className="choice-label-name">{card.right.label}</span>
                </div>
                <p className="choice-feedback-desc">{card.right.feedback}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-primary" onClick={onClose}>
            Retour à la décision
          </button>
        </div>
      </div>
    </div>
  );
};
