import React from 'react';
import { AlertTriangle, RotateCcw, History, LayoutGrid, BookOpen } from 'lucide-react';
import type { GameOverInfo } from '../types/game';

interface GameOverModalProps {
  info: GameOverInfo | null;
  turnCount: number;
  targetTurns: number;
  onRestart: () => void;
  onChangeMode: () => void;
  onOpenHistory: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  info,
  turnCount,
  targetTurns,
  onRestart,
  onChangeMode,
  onOpenHistory
}) => {
  if (!info) return null;

  const progressPercent = Math.round((turnCount / targetTurns) * 100);

  return (
    <div className="modal-backdrop">
      <div className="game-over-modal-card" role="dialog" aria-labelledby="gameover-title">
        <div className="game-over-header">
          <div className="game-over-icon-box">
            <AlertTriangle size={36} className="game-over-icon" />
          </div>
          <span className="game-over-badge">Fin de mandat géopolitique</span>
          <h2 id="gameover-title" className="game-over-title">
            {info.title}
          </h2>
        </div>

        <div className="game-over-body">
          <div className="game-over-desc-box">
            <p className="game-over-description">{info.description}</p>
          </div>

          <div className="game-over-hggsp-box">
            <div className="hggsp-box-title">
              <BookOpen size={16} />
              <span>Analyse notionnelle pour le Bac</span>
            </div>
            <p className="hggsp-box-text">{info.historicalContext}</p>
          </div>

          <div className="game-over-stats-grid">
            <div className="stat-card">
              <span className="stat-label">Décisions survécues</span>
              <span className="stat-value">{turnCount}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Progression mandat</span>
              <span className="stat-value">{progressPercent}%</span>
            </div>
          </div>
        </div>

        <div className="game-over-actions">
          <button type="button" className="btn-primary" onClick={onRestart}>
            <RotateCcw size={18} />
            <span>Réessayer ce scénario</span>
          </button>

          <div className="game-over-secondary-actions">
            <button type="button" className="btn-secondary" onClick={onOpenHistory}>
              <History size={16} />
              <span>Revoir les cartes jouées</span>
            </button>
            <button type="button" className="btn-secondary" onClick={onChangeMode}>
              <LayoutGrid size={16} />
              <span>Changer de mode</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
