import { GameEngine, getTierBadge, CAMPAIGN_ACTS } from '../engine/gameEngine';
import { NOTIONS_GLOSSARY, type NotionDefinition } from '../data/notionsGlossary';
import { soundManager } from '../utils/audio';
import type { GameState, GaugeId, Card, GameMode } from '../types/game';

const GAUGE_SHORT_NAMES: Record<GaugeId, string> = {
  souverainete: 'Souveraineté',
  cooperation: 'Coopération',
  cohesion: 'Cohésion',
  durabilite: 'Ressources'
};

export class DomUI {
  private engine: GameEngine;
  private container: HTMLElement;
  private unsubscribe: () => void;

  // UI state for dragging
  private isDragging = false;
  private startX = 0;
  private startY = 0;
  private currentX = 0;
  private cardEl: HTMLElement | null = null;
  private activeDirection: 'left' | 'right' | null = null;

  // Active modals state
  private activeModal: 'none' | 'gameover' | 'victory' | 'history' | 'mode' | 'pedagogy' | 'act_intro' | 'notion_detail' = 'none';
  private selectedNotion: NotionDefinition | null = null;
  private deferredPrompt: any = null;

  constructor(container: HTMLElement, engine: GameEngine) {
    this.container = container;
    this.engine = engine;

    this.unsubscribe = this.engine.subscribe((state) => {
      this.render(state);
    });

    this.setupGlobalListeners();
  }

  private setupGlobalListeners(): void {
    // Keyboard support
    window.addEventListener('keydown', (e) => {
      const state = this.engine.getState();
      if (this.activeModal !== 'none' || state.isGameOver || state.isVictory) return;

      if (state.isExplaining) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          this.engine.continueNext();
        }
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.triggerChoice('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.triggerChoice('right');
      } else if (e.key === ' ' || e.key === 'h' || e.key === 'b') {
        e.preventDefault();
        this.activeModal = 'pedagogy';
        this.render(this.engine.getState());
      }
    });

    // PWA Install prompt listener
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.render(this.engine.getState());
    });
  }

  public destroy(): void {
    this.unsubscribe();
  }

  private triggerChoice(direction: 'left' | 'right'): void {
    soundManager.playCardSwipe(direction);
    this.activeDirection = null;

    if (this.cardEl) {
      const flyX = direction === 'left' ? -500 : 500;
      const flyRot = direction === 'left' ? -35 : 35;
      this.cardEl.style.transition = 'transform 0.3s ease-out, opacity 0.3s ease-out';
      this.cardEl.style.transform = `translate3d(${flyX}px, 0px, 0) rotate(${flyRot}deg)`;
      this.cardEl.style.opacity = '0';
    }

    setTimeout(() => {
      this.engine.makeChoice(direction);
    }, 280);
  }

  private render(state: GameState): void {
    this.container.innerHTML = `
      <div class="game-app-container">
        <div class="game-card-screen">
          ${this.renderHeader(state)}
          ${this.renderCardArena(state)}
          ${this.renderFooter(state)}
          ${this.renderModals(state)}
        </div>
      </div>
    `;

    this.bindEvents(state);
  }

  private renderHeader(state: GameState): string {
    const gauges = state.gauges;
    const currentCard = state.deck[state.currentCardIndex];
    const previewEffects = this.activeDirection && currentCard
      ? (this.activeDirection === 'left' ? currentCard.left.effects : currentCard.right.effects)
      : null;

    const gaugeConfig: Array<{ id: GaugeId; label: string; icon: string }> = [
      { id: 'souverainete', label: 'Souveraineté', icon: '🛡️' },
      { id: 'cooperation', label: 'Coopération', icon: '🌐' },
      { id: 'cohesion', label: 'Cohésion', icon: '⚖️' },
      { id: 'durabilite', label: 'Ressources', icon: '🌿' }
    ];

    return `
      <header class="game-header">
        <div class="header-top-bar">
          <button class="mode-button" id="btn-mode-select" title="Changer de mode">
            <span>Mode : <strong>${this.formatModeName(state.mode)}</strong></span>
            <span style="font-size: 10px;">▼</span>
          </button>
          <div class="header-actions" style="display: flex; gap: 6px;">
            <button class="icon-button" id="btn-history" title="Historique (${state.history.length})">📜</button>
            <button class="icon-button" id="btn-pedagogy" title="Fiche pédagogique & Glossaire">📚</button>
            ${this.deferredPrompt ? '<button class="icon-button pwa-install" id="btn-install" title="Installer PWA">📲</button>' : ''}
          </div>
        </div>
        <div class="gauges-grid">
          ${gaugeConfig.map(g => {
            const val = gauges[g.id];
            const isCritical = val <= 20 || val >= 80;
            const isExtreme = val <= 10 || val >= 90;
            const cardClass = isExtreme ? 'gauge-extreme' : (isCritical ? 'gauge-critical' : '');
            const hasImpact = previewEffects && previewEffects[g.id] !== 0;

            return `
              <div class="gauge-card ${cardClass}" id="gauge-card-${g.id}">
                <div class="gauge-icon-container">
                  <span>${g.icon}</span>
                  ${hasImpact ? '<div class="gauge-impact-dot"></div>' : ''}
                </div>
                <div class="gauge-bar-track">
                  <div class="gauge-bar-fill" style="height: ${val}%; background-color: ${this.getGaugeColor(val)}"></div>
                </div>
                <span class="gauge-label">${g.label}</span>
                <span class="gauge-value">${val}%</span>
              </div>
            `;
          }).join('')}
        </div>
        <div style="text-align: center; font-size: 0.72rem; color: var(--text-muted); margin-top: 4px;">
          Tour ${state.turnCount} / ${state.targetTurns}
        </div>
      </header>
    `;
  }

  private formatModeName(mode: GameMode): string {
    switch (mode) {
      case 'bac_challenge': return 'Défi Bac (25 c.)';
      case 'full_deck': return 'Grand Tour (100 c.)';
      case 'tier_fondamental': return 'Axes Fondamentaux';
      case 'tier_auteur': return 'Auteurs & Pensées';
      case 'tier_etude_de_cas': return 'Études de Cas';
      case 'campaign': return `Campagne Acte ${this.engine.getState().campaignAct || 1}/4`;
    }
  }

  private getGaugeColor(val: number): string {
    if (val <= 15 || val >= 85) return 'var(--red-danger)';
    if (val <= 25 || val >= 75) return 'var(--amber-accent)';
    return 'var(--green-accent)';
  }

  private renderCardArena(state: GameState): string {
    if (state.isGameOver || state.isVictory) {
      return `<div class="card-empty-state" style="text-align: center; padding: 40px; color: var(--text-muted);">Partie terminée. Consultez les résultats.</div>`;
    }

    const card: Card = state.deck[state.currentCardIndex];
    if (!card) {
      return `<div class="card-empty-state" style="text-align: center; padding: 40px; color: var(--text-muted);">Aucune carte disponible.</div>`;
    }

    const badge = getTierBadge(card.tier);

    // Si on est en phase d'explication après réponse
    if (state.isExplaining && state.explainedChoice) {
      const choice = state.explainedChoice;
      const isLeft = choice.direction === 'left';
      return `
        <main class="game-arena">
          <div class="card-stack-container">
            <div class="swipe-card-wrapper is-top card-explaining" id="explanation-card" style="touch-action: none; cursor: pointer;">
              <div class="swipe-card-inner explanation-card-inner">
                <div class="card-header">
                  <span class="explanation-badge">
                    <span>✨</span>
                    <span>Conséquence Géopolitique</span>
                  </span>
                  <button type="button" class="memo-button" id="btn-card-pedagogy" title="Fiche Bac">
                    <span>📚 Fiche Bac</span>
                  </button>
                </div>

                <div class="explanation-decision-box" style="margin: 12px 0 8px;">
                  <span class="decision-lead" style="font-size: 0.72rem; color: var(--gold-primary); text-transform: uppercase; font-weight: 700;">
                    ${isLeft ? '← Option A (Gauche)' : 'Option B (Droite) →'} :
                  </span>
                  <p class="decision-title" style="font-size: 1rem; font-weight: 700; color: #ffffff; margin-top: 2px;">« ${choice.label} »</p>
                </div>

                <div class="explanation-body-box" style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 8px 4px;">
                  <p class="explanation-text" style="font-size: 0.95rem; line-height: 1.5; color: #e2e8f0; text-align: center;">${choice.feedback}</p>
                </div>

                <div class="explanation-effects-summary" style="display: flex; justify-content: center; flex-wrap: wrap; gap: 6px; margin: 10px 0;">
                  ${(Object.keys(choice.effects) as GaugeId[])
                    .filter(id => choice.effects[id] !== 0)
                    .map(id => {
                      const val = choice.effects[id];
                      const isPos = val > 0;
                      return `
                        <span class="effect-chip ${isPos ? 'chip-positive' : 'chip-negative'}">
                          ${isPos ? `+${val}` : `${val}`} ${GAUGE_SHORT_NAMES[id]}
                        </span>
                      `;
                    }).join('')}
                </div>

                <div class="continue-prompt-bar" style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px; background: rgba(255, 255, 255, 0.05); border-radius: var(--radius-sm); font-size: 0.75rem; color: var(--gold-primary); font-weight: 600;">
                  <span>Cliquez n'importe où pour continuer</span>
                  <span style="font-size: 14px;">➔</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      `;
    }

    // Face Normale (Dilemme / Question)
    return `
      <main class="game-arena">
        <div class="card-stack-container">
          <div class="swipe-card-wrapper is-top" id="swipe-card" tabindex="0" style="touch-action: none;">
            <div class="swipe-card-inner">
              <div class="card-header">
                <span class="tier-tag ${badge.className}">${badge.icon} ${badge.label}</span>
                <button type="button" class="memo-button" id="btn-card-pedagogy">📚 Fiche Bac</button>
              </div>
              <div class="speaker-section">
                <div class="speaker-avatar">🏛️</div>
                <div class="speaker-meta">
                  <h3 class="speaker-name">${card.speaker}</h3>
                  <span class="speaker-jalon">${card.pedagogy.jalon_programme}</span>
                </div>
              </div>
              <div class="prompt-container">
                <p class="prompt-text">« ${card.prompt} »</p>
              </div>
              <div class="card-notions-list">
                ${card.pedagogy.notions.map(n => `<span class="notion-chip clickable-notion" data-notion="${n}" style="cursor: pointer;" title="Cliquer pour voir la définition">🏷️ ${n}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- Overlay Central Fixe lors du Swipe (Stationnaire avec points et texte) -->
        <div class="center-choice-overlay-container" id="choice-overlay" style="display: none;" aria-live="polite">
          <div class="center-choice-card" id="center-choice-card-inner">
            <div class="center-choice-header" id="center-choice-header-text">OPTION A</div>
            <p class="center-choice-text" id="center-choice-text">Texte du choix...</p>
            <div class="center-choice-effects-row" id="center-choice-effects-row"></div>
          </div>
        </div>
      </main>

      <div class="quick-actions-bar">
        <button type="button" class="quick-action-btn btn-left" id="btn-choice-left" title="Choisir l'option gauche">
          <span class="action-label">← ${card.left.label}</span>
        </button>
        <button type="button" class="quick-action-btn btn-right" id="btn-choice-right" title="Choisir l'option droite">
          <span class="action-label">${card.right.label} →</span>
        </button>
      </div>
    `;
  }

  private renderFooter(state: GameState): string {
    if (state.isExplaining) {
      return `<footer class="game-footer" style="text-align: center; font-size: 0.72rem; color: var(--gold-primary); margin-top: 4px;">Cliquez sur la carte ou appuyez sur Espace pour continuer</footer>`;
    }
    return `<footer class="game-footer" style="text-align: center; font-size: 0.7rem; color: var(--text-dim); margin-top: 4px;">Glissez la carte ou utilisez les boutons / flèches du clavier</footer>`;
  }

  private renderModals(state: GameState): string {
    if (state.showActIntro && this.activeModal === 'none') this.activeModal = 'act_intro';
    if (state.isGameOver && this.activeModal === 'none') this.activeModal = 'gameover';
    if (state.isVictory && this.activeModal === 'none') this.activeModal = 'victory';

    if (this.activeModal === 'none') return '';

    let modalContent = '';
    if (this.activeModal === 'act_intro' && state.campaignAct) {
      const act = CAMPAIGN_ACTS.find(a => a.actNumber === state.campaignAct) || CAMPAIGN_ACTS[0];
      modalContent = `
        <div class="modal-card act-intro-modal" style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 24px; max-width: 420px; text-align: center;">
          <div style="font-size: 32px; margin-bottom: 8px;">📜</div>
          <div style="font-size: 0.75rem; font-weight: 800; color: var(--gold-primary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">ACTE ${act.actNumber} / 4</div>
          <h2 class="modal-title" style="font-size: 1.25rem; margin-bottom: 6px; color: var(--text-main);">${act.title}</h2>
          <h3 style="color: var(--gold-primary); margin-bottom: 12px; font-size: 0.85rem;">${act.subtitle} (${act.historicalPeriod})</h3>
          <p style="line-height: 1.5; font-size: 0.9rem; color: var(--text-muted); margin-bottom: 20px;">${act.narrativeIntro}</p>
          <button class="primary-btn" id="btn-start-act" style="background: var(--gold-primary); color: #0a0d14; border: none; padding: 10px 20px; border-radius: var(--radius-sm); font-weight: 700; cursor: pointer; width: 100%;">Commencer l'Acte</button>
        </div>
      `;
    } else if (this.activeModal === 'gameover' && state.gameOverInfo) {
      const info = state.gameOverInfo;
      modalContent = `
        <div class="modal-card game-over-modal" style="background: var(--bg-surface); border: 1px solid rgba(239, 68, 68, 0.4); border-radius: var(--radius-md); padding: 24px; max-width: 420px; text-align: center;">
          <div style="font-size: 32px; margin-bottom: 8px;">⚠️</div>
          <h2 class="modal-title game-over-title" style="color: var(--red-danger); font-size: 1.2rem; margin-bottom: 10px;">${info.title}</h2>
          <p style="font-size: 0.88px; color: var(--text-main); margin-bottom: 14px; line-height: 1.4;">${info.description}</p>
          <div class="historical-box" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px; margin-bottom: 18px; text-align: left; font-size: 0.8rem; color: var(--text-muted);">
            <strong style="color: var(--gold-primary); display: block; margin-bottom: 4px;">Contexte Historique HGGSP</strong>
            ${info.historicalContext}
          </div>
          <button class="primary-btn" id="btn-restart" style="background: var(--gold-primary); color: #0a0d14; border: none; padding: 10px 20px; border-radius: var(--radius-sm); font-weight: 700; cursor: pointer; width: 100%;">Recommencer une partie</button>
        </div>
      `;
    } else if (this.activeModal === 'victory') {
      modalContent = `
        <div class="modal-card victory-modal" style="background: var(--bg-surface); border: 1px solid rgba(212, 175, 55, 0.4); border-radius: var(--radius-md); padding: 24px; max-width: 420px; text-align: center;">
          <div style="font-size: 32px; margin-bottom: 8px;">🏆</div>
          <h2 class="modal-title victory-title" style="color: var(--gold-primary); font-size: 1.25rem; margin-bottom: 10px;">Triomphe Diplomatique !</h2>
          <p style="font-size: 0.9rem; color: var(--text-main); margin-bottom: 14px; line-height: 1.4;">Vous avez triomphé de la chronique historique du Thème 2 ! Votre équilibre stratégique a préservé l'État à travers les âges.</p>
          <div class="score-summary" style="display: flex; justify-content: space-around; background: rgba(255, 255, 255, 0.03); padding: 10px; border-radius: var(--radius-sm); margin-bottom: 18px; font-size: 0.85rem;">
            <span>Tours : <strong>${state.turnCount}</strong></span>
            <span>Décisions : <strong>${state.history.length}</strong></span>
          </div>
          <button class="primary-btn" id="btn-restart" style="background: var(--gold-primary); color: #0a0d14; border: none; padding: 10px 20px; border-radius: var(--radius-sm); font-weight: 700; cursor: pointer; width: 100%;">Relancer une partie</button>
        </div>
      `;
    } else if (this.activeModal === 'history') {
      modalContent = `
        <div class="modal-card drawer-modal" style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); width: 90%; max-width: 440px; max-height: 80vh; display: flex; flex-direction: column;">
          <div class="drawer-header" style="display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-bottom: 1px solid var(--border-subtle);">
            <h2 class="drawer-title" style="font-size: 1rem; color: var(--text-main);">📜 Historique des Décisions</h2>
            <button class="close-btn" id="btn-close-modal" style="background: transparent; border: none; color: var(--text-muted); font-size: 1.2rem; cursor: pointer;">✕</button>
          </div>
          <div class="drawer-body" style="padding: 14px 18px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;">
            ${state.history.length === 0 ? '<p style="color: var(--text-muted); text-align: center;">Aucune décision enregistrée.</p>' : state.history.map(h => `
              <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px; font-size: 0.8rem;">
                <div style="color: var(--gold-primary); font-weight: 600; margin-bottom: 2px;">Tour ${h.turn} • ${h.card.speaker}</div>
                <div style="color: var(--text-main); margin-bottom: 4px;">Choix : <strong>${h.choiceLabel}</strong> (${h.choice === 'left' ? '←' : '→'})</div>
                <div style="color: var(--text-muted); font-size: 0.75rem; line-height: 1.3;">${h.feedback}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else if (this.activeModal === 'mode') {
      modalContent = `
        <div class="modal-card mode-modal" style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); width: 90%; max-width: 440px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="drawer-header" style="display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-bottom: 1px solid var(--border-subtle);">
            <h2 class="drawer-title" style="font-size: 1rem; color: var(--text-main);">⚙️ Sélectionner un Mode de Jeu</h2>
            <button class="close-btn" id="btn-close-modal" style="background: transparent; border: none; color: var(--text-muted); font-size: 1.2rem; cursor: pointer;">✕</button>
          </div>
          <div class="mode-list" style="padding: 14px 18px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;">
            <button class="mode-option-btn highlight-mode" data-mode="campaign" style="background: rgba(212, 175, 55, 0.12); border: 1px solid rgba(212, 175, 55, 0.4); border-radius: var(--radius-sm); padding: 10px 12px; text-align: left; cursor: pointer; color: var(--text-main);">
              <strong style="display: block; font-size: 0.9rem; color: var(--gold-primary); margin-bottom: 2px;">📖 Campagne Scénarisée (40 tours)</strong>
              <span style="font-size: 0.75rem; color: var(--text-muted);">Traversez les 4 grands actes de Westphalie à nos jours avec un fil conducteur historique.</span>
            </button>
            <button class="mode-option-btn" data-mode="bac_challenge" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px 12px; text-align: left; cursor: pointer; color: var(--text-main);">
              <strong style="display: block; font-size: 0.9rem; margin-bottom: 2px;">Défi Bac (25 cartes)</strong>
              <span style="font-size: 0.75rem; color: var(--text-muted);">Équilibre parfait entre fondamentaux, auteurs et études de cas.</span>
            </button>
            <button class="mode-option-btn" data-mode="full_deck" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px 12px; text-align: left; cursor: pointer; color: var(--text-main);">
              <strong style="display: block; font-size: 0.9rem; margin-bottom: 2px;">Grand Tour (100 cartes)</strong>
              <span style="font-size: 0.75rem; color: var(--text-muted);">Intégralité du deck HGGSP T2. Réservé aux experts.</span>
            </button>
            <button class="mode-option-btn" data-mode="tier_fondamental" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px 12px; text-align: left; cursor: pointer; color: var(--text-main);">
              <strong style="display: block; font-size: 0.9rem; margin-bottom: 2px;">Axes Fondamentaux (25 cartes)</strong>
              <span style="font-size: 0.75rem; color: var(--text-muted);">Focus exclusif sur Westphalie, Clausewitz, l'ONU et la paix.</span>
            </button>
            <button class="mode-option-btn" data-mode="tier_auteur" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px 12px; text-align: left; cursor: pointer; color: var(--text-main);">
              <strong style="display: block; font-size: 0.9rem; margin-bottom: 2px;">Auteurs & Pensées (25 cartes)</strong>
              <span style="font-size: 0.75rem; color: var(--text-muted);">Focus sur les théoriciens : Kant, Aron, Hobbes, Morgenthau, etc.</span>
            </button>
            <button class="mode-option-btn" data-mode="tier_etude_de_cas" style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px 12px; text-align: left; cursor: pointer; color: var(--text-main);">
              <strong style="display: block; font-size: 0.9rem; margin-bottom: 2px;">Études de Cas (25 cartes)</strong>
              <span style="font-size: 0.75rem; color: var(--text-muted);">Conflits et résolutions contemporains et historiques.</span>
            </button>
          </div>
        </div>
      `;
    } else if (this.activeModal === 'pedagogy') {
      const currentCard = state.deck[state.currentCardIndex];
      const ped = currentCard?.pedagogy;
      modalContent = `
        <div class="modal-card pedagogy-modal" style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); width: 90%; max-width: 440px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="drawer-header" style="display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-bottom: 1px solid var(--border-subtle);">
            <h2 class="drawer-title" style="font-size: 1rem; color: var(--text-main);">📚 Fiche Pédagogique HGGSP</h2>
            <button class="close-btn" id="btn-close-modal" style="background: transparent; border: none; color: var(--text-muted); font-size: 1.2rem; cursor: pointer;">✕</button>
          </div>
          <div class="drawer-body" style="padding: 14px 18px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; font-size: 0.85rem;">
            ${ped ? `
              <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px;">
                <strong style="color: var(--gold-primary); display: block; margin-bottom: 4px;">Jalon du Programme</strong>
                <p style="color: var(--text-main);">${ped.jalon_programme}</p>
              </div>
              <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px;">
                <strong style="color: var(--gold-primary); display: block; margin-bottom: 6px;">Notions Clés</strong>
                <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                  ${ped.notions.map(n => `<span style="background: rgba(255, 255, 255, 0.06); padding: 2px 6px; border-radius: 4px; font-size: 0.72rem; color: var(--text-muted);">${n}</span>`).join('')}
                </div>
              </div>
              <div style="background: rgba(212, 175, 55, 0.1); border: 1px solid rgba(212, 175, 55, 0.3); border-radius: var(--radius-sm); padding: 10px;">
                <strong style="color: var(--gold-primary); display: block; margin-bottom: 4px;">💡 À retenir pour la copie du Bac</strong>
                <p style="color: var(--text-main);">${ped.a_retenir_copie}</p>
              </div>
            ` : '<p style="color: var(--text-muted); text-align: center;">Aucune fiche active.</p>'}
          </div>
        </div>
      `;
    } else if (this.activeModal === 'notion_detail' && this.selectedNotion) {
      const n = this.selectedNotion;
      modalContent = `
        <div class="modal-card notion-modal" style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); width: 90%; max-width: 440px; max-height: 85vh; display: flex; flex-direction: column;">
          <div class="drawer-header" style="display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-bottom: 1px solid var(--border-subtle);">
            <h2 class="drawer-title" style="font-size: 1rem; color: var(--gold-primary);">📖 Glossaire : ${n.notion}</h2>
            <button class="close-btn" id="btn-close-modal" style="background: transparent; border: none; color: var(--text-muted); font-size: 1.2rem; cursor: pointer;">✕</button>
          </div>
          <div class="drawer-body" style="padding: 14px 18px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; font-size: 0.85rem;">
            <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px;">
              <strong style="color: var(--gold-primary); display: block; margin-bottom: 4px;">Définition</strong>
              <p style="color: var(--text-main); line-height: 1.4;">${n.definition}</p>
            </div>
            <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px;">
              <strong style="color: var(--gold-primary); display: block; margin-bottom: 4px;">Exemplification & Jalon</strong>
              <p style="color: var(--text-main); margin-bottom: 4px;">${n.exemplification}</p>
              <span style="font-size: 0.75rem; color: var(--text-muted); font-style: italic;">Jalon : ${n.jalon_lie}</span>
            </div>
            ${n.auteurs && n.auteurs.length > 0 ? `
              <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 10px;">
                <strong style="color: var(--gold-primary); display: block; margin-bottom: 6px;">Auteurs associés</strong>
                <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                  ${n.auteurs.map(a => `<span style="background: rgba(245, 158, 11, 0.15); color: #fbbf24; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">${a}</span>`).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    return `
      <div class="modal-backdrop" id="modal-backdrop" style="position: fixed; inset: 0; background: rgba(0, 0, 0, 0.7); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; z-index: 1000;">
        ${modalContent}
      </div>
    `;
  }

  private updatePreviewUI(direction: 'left' | 'right' | null, card: Card): void {
    const choiceOverlay = document.getElementById('choice-overlay');
    const choiceHeaderText = document.getElementById('center-choice-header-text');
    const choiceText = document.getElementById('center-choice-text');
    const centerChoiceCard = document.getElementById('center-choice-card-inner');
    const effectsRow = document.getElementById('center-choice-effects-row');

    if (!choiceOverlay || !centerChoiceCard || !choiceHeaderText || !choiceText || !effectsRow) return;

    if (!direction) {
      choiceOverlay.style.display = 'none';
      // Supprimer les impact dots
      document.querySelectorAll('.gauge-impact-dot').forEach(dot => dot.remove());
      return;
    }

    const choice = direction === 'left' ? card.left : card.right;
    const isLeft = direction === 'left';

    choiceOverlay.style.display = 'block';
    centerChoiceCard.className = `center-choice-card choice-${direction}`;
    choiceHeaderText.innerHTML = isLeft ? '← OPTION A (REFUSER / MODÉRER)' : 'OPTION B (VALIDER / ENGAGER) →';
    choiceText.textContent = choice.label;

    // Afficher les points dans l'overlay
    effectsRow.innerHTML = (Object.keys(choice.effects) as GaugeId[])
      .filter(id => choice.effects[id] !== 0)
      .map(id => {
        const val = choice.effects[id];
        const isPos = val > 0;
        return `<span class="effect-chip ${isPos ? 'chip-positive' : 'chip-negative'}">${isPos ? `+${val}` : `${val}`} ${GAUGE_SHORT_NAMES[id]}</span>`;
      }).join('');

    // Afficher les points d'impact sur les jauges de l'en-tête
    (Object.keys(choice.effects) as GaugeId[]).forEach(id => {
      const gaugeCard = document.getElementById(`gauge-card-${id}`);
      if (!gaugeCard) return;
      const iconContainer = gaugeCard.querySelector('.gauge-icon-container');
      if (!iconContainer) return;

      const existingDot = iconContainer.querySelector('.gauge-impact-dot');
      if (choice.effects[id] !== 0) {
        if (!existingDot) {
          const dot = document.createElement('div');
          dot.className = 'gauge-impact-dot';
          iconContainer.appendChild(dot);
        }
      } else {
        if (existingDot) existingDot.remove();
      }
    });
  }

  private bindEvents(state: GameState): void {
    // Mode button
    const btnMode = document.getElementById('btn-mode-select');
    if (btnMode) {
      btnMode.addEventListener('click', () => {
        this.activeModal = 'mode';
        this.render(this.engine.getState());
      });
    }

    // History button
    const btnHistory = document.getElementById('btn-history');
    if (btnHistory) {
      btnHistory.addEventListener('click', () => {
        this.activeModal = 'history';
        this.render(this.engine.getState());
      });
    }

    // Pedagogy buttons
    const btnPedagogy = document.getElementById('btn-pedagogy');
    const btnCardPedagogy = document.getElementById('btn-card-pedagogy');
    const openPedagogy = (e: Event) => {
      e.stopPropagation();
      this.activeModal = 'pedagogy';
      this.render(this.engine.getState());
    };
    if (btnPedagogy) btnPedagogy.addEventListener('click', openPedagogy);
    if (btnCardPedagogy) btnCardPedagogy.addEventListener('click', openPedagogy);

    // Clickable notion chips
    const currentCard = state.deck[state.currentCardIndex];
    document.querySelectorAll('.clickable-notion').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const notionName = chip.getAttribute('data-notion');
        if (notionName) {
          const foundKey = Object.keys(NOTIONS_GLOSSARY).find(k => k.toLowerCase() === notionName.toLowerCase());
          if (foundKey) {
            this.selectedNotion = NOTIONS_GLOSSARY[foundKey];
          } else {
            this.selectedNotion = {
              notion: notionName,
              definition: `Notion clé du programme HGGSP étudiée dans le cadre du Thème 2.`,
              exemplification: `Illustrée par les dilemmes et enjeux géopolitiques du thème.`,
              auteurs: [],
              axe: 'Thème 2',
              jalon_lie: currentCard?.pedagogy.jalon_programme || ''
            };
          }
          this.activeModal = 'notion_detail';
          this.render(this.engine.getState());
        }
      });
    });

    // Install PWA button
    const btnInstall = document.getElementById('btn-install');
    if (btnInstall && this.deferredPrompt) {
      btnInstall.addEventListener('click', async () => {
        this.deferredPrompt.prompt();
        const { outcome } = await this.deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          this.deferredPrompt = null;
        }
        this.render(this.engine.getState());
      });
    }

    // Close modals
    const closeModal = document.getElementById('btn-close-modal');
    const backdrop = document.getElementById('modal-backdrop');
    if (closeModal || backdrop) {
      const closeFn = (e: MouseEvent) => {
        if (e.target === backdrop || e.target === closeModal) {
          this.activeModal = 'none';
          this.selectedNotion = null;
          this.render(this.engine.getState());
        }
      };
      if (closeModal) closeModal.addEventListener('click', closeFn);
      if (backdrop) backdrop.addEventListener('click', closeFn);
    }

    // Restart buttons
    const btnRestart = document.getElementById('btn-restart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        this.activeModal = 'none';
        this.selectedNotion = null;
        this.engine.reset();
      });
    }

    // Start act button
    const btnStartAct = document.getElementById('btn-start-act');
    if (btnStartAct) {
      btnStartAct.addEventListener('click', () => {
        this.activeModal = 'none';
        this.engine.dismissActIntro();
      });
    }

    // Mode selection options
    document.querySelectorAll('.mode-option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode') as GameMode;
        if (mode) {
          this.activeModal = 'none';
          this.selectedNotion = null;
          this.engine.reset(mode);
        }
      });
    });

    // En phase d'explication : clic n'importe où sur la carte passe à la suite
    const explanationCard = document.getElementById('explanation-card');
    if (explanationCard) {
      explanationCard.addEventListener('click', () => {
        this.engine.continueNext();
      });
      return;
    }

    // Quick action buttons under card
    const btnLeft = document.getElementById('btn-choice-left');
    const btnRight = document.getElementById('btn-choice-right');
    if (btnLeft && currentCard) {
      btnLeft.addEventListener('click', () => this.triggerChoice('left'));
      btnLeft.addEventListener('mouseenter', () => this.updatePreviewUI('left', currentCard));
      btnLeft.addEventListener('mouseleave', () => this.updatePreviewUI(null, currentCard));
    }
    if (btnRight && currentCard) {
      btnRight.addEventListener('click', () => this.triggerChoice('right'));
      btnRight.addEventListener('mouseenter', () => this.updatePreviewUI('right', currentCard));
      btnRight.addEventListener('mouseleave', () => this.updatePreviewUI(null, currentCard));
    }

    // Swipe Card Pointer Events (Tactile & Souris)
    this.cardEl = document.getElementById('swipe-card');

    if (this.cardEl && currentCard && !state.isGameOver && !state.isVictory && !state.isExplaining) {
      const el = this.cardEl;

      const onPointerDown = (e: PointerEvent) => {
        // Ignorer clic sur bouton fiche bac
        if ((e.target as HTMLElement).closest('.memo-button') || (e.target as HTMLElement).closest('.clickable-notion')) {
          return;
        }

        this.isDragging = true;
        this.startX = e.clientX;
        this.startY = e.clientY;
        this.currentX = 0;

        try {
          el.setPointerCapture(e.pointerId);
        } catch {}

        el.style.transition = 'none';
        soundManager.playCardMove();
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!this.isDragging) return;

        const deltaX = e.clientX - this.startX;
        const deltaY = (e.clientY - this.startY) * 0.25;
        this.currentX = deltaX;
        const rot = deltaX * 0.07;

        el.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) rotate(${rot}deg)`;

        // Mise à jour de l'overlay central stationnaire et des points d'impact
        if (deltaX < -25) {
          this.activeDirection = 'left';
          this.updatePreviewUI('left', currentCard);
        } else if (deltaX > 25) {
          this.activeDirection = 'right';
          this.updatePreviewUI('right', currentCard);
        } else {
          this.activeDirection = null;
          this.updatePreviewUI(null, currentCard);
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (!this.isDragging) return;
        this.isDragging = false;

        try {
          el.releasePointerCapture(e.pointerId);
        } catch {}

        this.updatePreviewUI(null, currentCard);

        const threshold = 80;
        if (this.currentX < -threshold) {
          this.triggerChoice('left');
        } else if (this.currentX > threshold) {
          this.triggerChoice('right');
        } else {
          // Retour fluide au centre
          el.style.transition = 'transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.2)';
          el.style.transform = 'translate3d(0px, 0px, 0) rotate(0deg)';
        }

        this.currentX = 0;
      };

      el.addEventListener('pointerdown', onPointerDown);
      el.addEventListener('pointermove', onPointerMove);
      el.addEventListener('pointerup', onPointerUp);
      el.addEventListener('pointercancel', onPointerUp);
    }
  }
}
