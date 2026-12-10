import React, { useState } from 'react';
import { X, Search, BookOpen, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import type { CardTier, HistoryEntry } from '../types/game';
import { getTierBadge } from '../utils/gameLogic';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryEntry[];
  onOpenCardPedagogy: (entry: HistoryEntry) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  history,
  onOpenCardPedagogy
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState<CardTier | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredHistory = history.filter((entry) => {
    const matchesTier = tierFilter === 'all' || entry.card.tier === tierFilter;
    const matchesSearch =
      searchTerm === '' ||
      entry.card.prompt.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.card.speaker.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.card.pedagogy.jalon_programme.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.card.pedagogy.notions.some((n) => n.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesTier && matchesSearch;
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="history-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title-group">
            <h2 className="drawer-title">Historique & Fiches Révision</h2>
            <span className="drawer-count">{history.length} cartes passées</span>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Fermer le tiroir d'historique"
          >
            <X size={20} />
          </button>
        </div>

        {/* Barre de recherche et filtres */}
        <div className="drawer-controls">
          <div className="search-bar">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Rechercher une notion, un auteur, un conflit..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            {searchTerm && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setSearchTerm('')}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="tier-filter-chips">
            {(['all', 'fondamental', 'auteur', 'etude_de_cas', 'soupape'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`filter-chip ${tierFilter === t ? 'active' : ''}`}
                onClick={() => setTierFilter(t)}
              >
                {t === 'all'
                  ? 'Toutes'
                  : t === 'fondamental'
                  ? 'Fondamentaux'
                  : t === 'auteur'
                  ? 'Auteurs'
                  : t === 'etude_de_cas'
                  ? 'Études de cas'
                  : 'Soupapes'}
              </button>
            ))}
          </div>
        </div>

        {/* Liste des cartes passées */}
        <div className="drawer-list">
          {filteredHistory.length === 0 ? (
            <div className="empty-history">
              <p>Aucune carte ne correspond aux critères.</p>
            </div>
          ) : (
            filteredHistory.map((entry, idx) => {
              const tierBadge = getTierBadge(entry.card.tier);
              const isExpanded = expandedId === entry.card.id;

              return (
                <article key={`${entry.card.id}-${idx}`} className="history-card-item">
                  <div className="history-card-top">
                    <div className="history-card-badges">
                      <span className="turn-tag">#{entry.turn}</span>
                      <span className={`tier-tag ${tierBadge.className}`}>
                        <span>{tierBadge.icon}</span>
                        <span>{tierBadge.label}</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      className="expand-btn"
                      onClick={() => setExpandedId(isExpanded ? null : entry.card.id)}
                      aria-expanded={isExpanded}
                      title={isExpanded ? 'Réduire' : 'Déplier les détails'}
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>

                  <div className="history-speaker-row">
                    <span className="history-speaker-name">{entry.card.speaker}</span>
                    <span className="history-jalon-name">{entry.card.pedagogy.jalon_programme}</span>
                  </div>

                  <p className="history-prompt">« {entry.card.prompt} »</p>

                  <div className="history-decision-taken">
                    <span className="decision-label-prefix">Décision retenue :</span>
                    <span className="decision-label-val">{entry.choiceLabel}</span>
                  </div>

                  <p className="history-feedback-text">{entry.feedback}</p>

                  {/* Section dépliée avec les notions et l'encadré pour la copie */}
                  {isExpanded && (
                    <div className="history-expanded-content">
                      <div className="history-notions-list">
                        {entry.card.pedagogy.notions.map((n, nIdx) => (
                          <span key={nIdx} className="notion-badge-small">
                            {n}
                          </span>
                        ))}
                      </div>

                      <div className="copie-box-mini">
                        <div className="copie-box-mini-header">
                          <span className="copie-label">À retenir pour la copie :</span>
                          <button
                            type="button"
                            className="copy-mini-btn"
                            onClick={() =>
                              handleCopy(entry.card.id, entry.card.pedagogy.a_retenir_copie)
                            }
                            title="Copier la formule"
                          >
                            {copiedId === entry.card.id ? <Check size={12} /> : <Copy size={12} />}
                            <span>{copiedId === entry.card.id ? 'Copié' : 'Copier'}</span>
                          </button>
                        </div>
                        <p className="copie-mini-text">{entry.card.pedagogy.a_retenir_copie}</p>
                      </div>

                      <button
                        type="button"
                        className="open-full-pedagogy-btn"
                        onClick={() => onOpenCardPedagogy(entry)}
                      >
                        <BookOpen size={14} />
                        <span>Ouvrir la fiche Bac complète</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
};
