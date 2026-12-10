import React from 'react';
import { X, Trophy, Sparkles, BookOpen, UserCheck, Globe2 } from 'lucide-react';
import type { GameMode } from '../types/game';

interface ModeSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  currentMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
}

interface ModeOption {
  id: GameMode;
  title: string;
  badge: string;
  cardCount: number;
  description: string;
  icon: typeof Trophy;
}

const MODES: ModeOption[] = [
  {
    id: 'bac_challenge',
    title: 'Défi Épreuve Bac',
    badge: 'Recommandé',
    cardCount: 25,
    description: 'Une simulation équilibrée combinant fondamentaux, penseurs et études de cas avec cartes de secours.',
    icon: Sparkles
  },
  {
    id: 'tier_auteur',
    title: 'Penseurs & Théoriciens',
    badge: 'Notions clés',
    cardCount: 25,
    description: 'Clausewitz, Aron, Kant, Galtung, Hobbes, Nye, Walzer, Arendt... Idéal pour muscler vos copies.',
    icon: UserCheck
  },
  {
    id: 'tier_fondamental',
    title: 'Axe Fondamental & Conflits',
    badge: 'Histoire & Concepts',
    cardCount: 25,
    description: 'Guerre de Sept Ans, guerres napoléoniennes, traités de Westphalie, sécurité collective et dissuasion.',
    icon: BookOpen
  },
  {
    id: 'tier_etude_de_cas',
    title: 'Études de Cas Contemporaines',
    badge: 'Actualité & Jalons',
    cardCount: 25,
    description: 'Moyen-Orient, conflits du Golfe, Ukraine, accords de paix en Colombie, lutte antiterroriste au Sahel.',
    icon: Globe2
  },
  {
    id: 'full_deck',
    title: 'Grand Chelem (Deck 100)',
    badge: 'Marathon Expert',
    cardCount: 100,
    description: 'Les 100 cartes complètes du Thème 2. Le défi ultime pour maîtriser la totalité du programme.',
    icon: Trophy
  }
];

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  isOpen,
  onClose,
  currentMode,
  onSelectMode
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="mode-selector-modal" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="modal-header">
          <h2 className="modal-title">Choisir un mode d'entraînement</h2>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Fermer">
            <X size={20} />
          </button>
        </div>

        <div className="modes-list">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const isSelected = currentMode === mode.id;

            return (
              <div
                key={mode.id}
                className={`mode-card ${isSelected ? 'mode-active' : ''}`}
                onClick={() => {
                  onSelectMode(mode.id);
                  onClose();
                }}
              >
                <div className="mode-icon-col">
                  <Icon size={24} className="mode-icon-svg" />
                </div>
                <div className="mode-info-col">
                  <div className="mode-title-row">
                    <h3 className="mode-name">{mode.title}</h3>
                    <span className="mode-badge">{mode.badge}</span>
                    <span className="mode-cards-count">{mode.cardCount} cartes</span>
                  </div>
                  <p className="mode-desc">{mode.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
