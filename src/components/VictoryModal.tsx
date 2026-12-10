import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, RotateCcw, History, LayoutGrid, CheckCircle2 } from 'lucide-react';
import type { GaugeId } from '../types/game';
import { soundManager } from '../utils/audio';

interface VictoryModalProps {
  turnCount: number;
  gauges: Record<GaugeId, number>;
  modeLabel: string;
  onRestart: () => void;
  onChangeMode: () => void;
  onOpenHistory: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  turnCount,
  gauges,
  modeLabel,
  onRestart,
  onChangeMode,
  onOpenHistory
}) => {
  useEffect(() => {
    soundManager.playVictory();
    // Feux d'artifice de confettis
    const duration = 2.5 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 }
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 }
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  return (
    <div className="modal-backdrop">
      <div className="victory-modal-card" role="dialog" aria-labelledby="victory-title">
        <div className="victory-header">
          <div className="victory-icon-box">
            <Award size={42} className="victory-icon" />
          </div>
          <span className="victory-badge">Objectif Bac HGGSP Atteint</span>
          <h2 id="victory-title" className="victory-title">
            Équilibre Géopolitique Maîtrisé !
          </h2>
          <p className="victory-subtitle">
            Vous avez conduit votre État à travers les {turnCount} crises majeures du « Thème 2 : Faire la guerre, faire la paix ».
          </p>
        </div>

        <div className="victory-body">
          <div className="victory-reflection-box">
            <CheckCircle2 size={18} className="reflection-icon" />
            <p className="reflection-text">
              Vous avez su concilier puissance étatique westphalienne, multilatéralisme onusien, soutien de l'opinion et rigueur stratégique. Ces arbitrages sont au cœur des attentes des correcteurs du Baccalauréat.
            </p>
          </div>

          <div className="victory-gauges-summary">
            <h4 className="gauges-summary-title">Bilan final de vos jauges :</h4>
            <div className="gauges-summary-grid">
              <div className="summary-item">
                <span className="summary-label">Souveraineté</span>
                <span className="summary-val">{gauges.souverainete}%</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Coopération</span>
                <span className="summary-val">{gauges.cooperation}%</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Cohésion</span>
                <span className="summary-val">{gauges.cohesion}%</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Ressources</span>
                <span className="summary-val">{gauges.durabilite}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="victory-actions">
          <button type="button" className="btn-primary" onClick={onRestart}>
            <RotateCcw size={18} />
            <span>Rejouer une session</span>
          </button>

          <div className="victory-secondary-actions">
            <button type="button" className="btn-secondary" onClick={onOpenHistory}>
              <History size={16} />
              <span>Consulter mes fiches mémo ({turnCount})</span>
            </button>
            <button type="button" className="btn-secondary" onClick={onChangeMode}>
              <LayoutGrid size={16} />
              <span>Changer de mode ({modeLabel})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
