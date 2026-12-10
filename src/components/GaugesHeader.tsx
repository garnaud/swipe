import React from 'react';
import { Shield, Globe, Users, Scale, Volume2, VolumeX, History, Sparkles } from 'lucide-react';
import type { GaugeId } from '../types/game';

interface GaugesHeaderProps {
  gauges: Record<GaugeId, number>;
  previewEffects: Record<GaugeId, number> | null;
  turnCount: number;
  targetTurns: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenHistory: () => void;
  activeModeLabel: string;
}

const GAUGE_CONFIG: Record<GaugeId, { label: string; icon: typeof Shield; color: string; desc: string }> = {
  souverainete: {
    label: 'Souveraineté',
    icon: Shield,
    color: '#3b82f6', // Bleu puissance
    desc: 'Puissance & Indépendance'
  },
  cooperation: {
    label: 'Coopération',
    icon: Globe,
    color: '#10b981', // Vert diplomatie
    desc: 'Droit & Multilatéralisme'
  },
  cohesion: {
    label: 'Cohésion',
    icon: Users,
    color: '#f59e0b', // Ambre opinion
    desc: 'Opinion & Société'
  },
  durabilite: {
    label: 'Ressources',
    icon: Scale,
    color: '#8b5cf6', // Violet équilibre
    desc: 'Économie & Logistique'
  }
};

export const GaugesHeader: React.FC<GaugesHeaderProps> = ({
  gauges,
  previewEffects,
  turnCount,
  targetTurns,
  isMuted,
  onToggleMute,
  onOpenHistory,
  activeModeLabel
}) => {
  return (
    <header className="game-header">
      <div className="header-top-bar">
        <div className="mode-pill" title="Mode de jeu sélectionné">
          <Sparkles size={14} className="mode-pill-icon" />
          <span>{activeModeLabel}</span>
          <span className="turn-counter">
            {turnCount} / {targetTurns}
          </span>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="icon-button"
            onClick={onToggleMute}
            title={isMuted ? 'Activer le son' : 'Couper le son'}
            aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={onOpenHistory}
            title="Historique & Fiches Bac"
            aria-label="Historique des décisions"
          >
            <History size={18} />
          </button>
        </div>
      </div>

      <div className="gauges-grid">
        {(Object.keys(GAUGE_CONFIG) as GaugeId[]).map((gaugeId) => {
          const config = GAUGE_CONFIG[gaugeId];
          const Icon = config.icon;
          const value = gauges[gaugeId];
          const effect = previewEffects ? previewEffects[gaugeId] || 0 : 0;
          const isCritical = value <= 20 || value >= 80;
          const isExtreme = value <= 10 || value >= 90;

          return (
            <div
              key={gaugeId}
              className={`gauge-card ${isCritical ? 'gauge-critical' : ''} ${isExtreme ? 'gauge-extreme' : ''}`}
              title={`${config.label} (${config.desc}) : ${value}/100`}
            >
              <div className="gauge-icon-container" style={{ color: config.color }}>
                <Icon size={22} className="gauge-icon" />
                {effect !== 0 && (
                  <span
                    className={`gauge-effect-dot ${effect > 0 ? 'effect-positive' : 'effect-negative'}`}
                  >
                    {effect > 0 ? '▲' : '▼'}
                  </span>
                )}
              </div>

              <div className="gauge-bar-track">
                <div
                  className="gauge-bar-fill"
                  style={{
                    height: `${value}%`,
                    backgroundColor: isCritical
                      ? value <= 20
                        ? '#ef4444'
                        : '#f97316'
                      : config.color
                  }}
                />
              </div>

              <span className="gauge-label">{config.label}</span>
              <span className="gauge-value">{value}</span>
            </div>
          );
        })}
      </div>
    </header>
  );
};
