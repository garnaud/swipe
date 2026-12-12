import { GameEngine, getTierBadge, CAMPAIGN_ACTS } from '../engine/gameEngine';
import { NOTIONS_GLOSSARY, type NotionDefinition } from '../data/notionsGlossary';
import type { GameState, GaugeId, Card, GameMode } from '../types/game';

export class DomUI {
  private engine: GameEngine;
  private container: HTMLElement;
  private unsubscribe: () => void;

  // UI state for dragging
  private isDragging = false;
  private startX = 0;
  private currentX = 0;
  private currentY = 0;
  private currentRot = 0;
  private cardEl: HTMLElement | null = null;
  private impactedGauges: GaugeId[] = [];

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
    // Keyboard support (Arrows)
    window.addEventListener('keydown', (e) => {
      const state = this.engine.getState();
      if (state.isGameOver || state.isVictory || this.activeModal !== 'none') return;
      if (e.key === 'ArrowLeft') {
        this.triggerSwipe('left');
      } else if (e.key === 'ArrowRight') {
        this.triggerSwipe('right');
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

  private triggerSwipe(direction: 'left' | 'right'): void {
    if (!this.cardEl) {
      this.engine.makeChoice(direction);
      return;
    }

    const flyX = direction === 'left' ? -500 : 500;
    const flyRot = direction === 'left' ? -35 : 35;
    this.cardEl.style.transition = 'transform 0.35s ease-out, opacity 0.35s ease-out';
    this.cardEl.style.transform = `translate(${flyX}px, ${this.currentY}px) rotate(${flyRot}deg)`;
    this.cardEl.style.opacity = '0';

    setTimeout(() => {
      this.impactedGauges = [];
      this.engine.makeChoice(direction);
    }, 300);
  }

  private render(state: GameState): void {
    this.container.innerHTML = `
      <div class="game-app-container">
        <div class="game-card-screen">
          ${this.renderHeader(state)}
          ${this.renderFeedbackBanner(state)}
          ${this.renderCardArea(state)}
          ${this.renderFooter(state)}
          ${this.renderModals(state)}
        </div>
      </div>
    `;

    this.bindEvents(state);
  }

  private renderHeader(state: GameState): string {
    const gauges = state.gauges;
    const gaugeConfig: Array<{ id: GaugeId; label: string; icon: string }> = [
      { id: 'souverainete', label: 'Souveraineté', icon: '🛡️' },
      { id: 'cooperation', label: 'Coopération', icon: '🌐' },
      { id: 'cohesion', label: 'Cohésion', icon: '⚖️' },
      { id: 'durabilite', label: 'Durabilité', icon: '🌿' }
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
            const hasImpact = this.impactedGauges.includes(g.id);
            return `
              <div class="gauge-card ${cardClass}">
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

  private renderFeedbackBanner(state: GameState): string {
    if (!state.lastFeedback) return '';
    return `
      <div class="feedback-toast">
        <div class="feedback-toast-header">
          <span class="feedback-speaker-tag">🗣️ ${state.lastFeedback.speaker}</span>
          <span class="feedback-choice-label">« ${state.lastFeedback.choiceLabel} »</span>
        </div>
        <div class="feedback-text">${state.lastFeedback.feedback}</div>
      </div>
    `;
  }

  private renderCardArea(state: GameState): string {
    if (state.isGameOver || state.isVictory) {
      return `<div class="card-empty-state" style="text-align: center; padding: 40px; color: var(--text-muted);">Partie terminée. Consultez les résultats.</div>`;
    }

    const card: Card = state.deck[state.currentCardIndex];
    if (!card) {
      return `<div class="card-empty-state" style="text-align: center; padding: 40px; color: var(--text-muted);">Aucune carte disponible.</div>`;
    }

    const badge = getTierBadge(card.tier);

    return `
      <main class="game-arena">
        <div class="card-stack-container">
          <div class="swipe-card-wrapper is-top" id="swipe-card" tabindex="0">
            <div class="swipe-card-inner">
              <div class="card-header">
                <span class="tier-tag ${badge.className}">${badge.icon} ${badge.label}</span>
                <button class="memo-button" id="btn-card-pedagogy">📚 Fiche Bac</button>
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

        <!-- Center Choice Overlay -->
        <div class="center-choice-overlay-container" id="choice-overlay" style="display: none;">
          <div class="center-choice-card" id="center-choice-card-inner">
            <div class="center-choice-header" id="center-choice-header-text">REFUSER</div>
            <div class="center-choice-text" id="center-choice-text">Libellé du choix</div>
          </div>
        </div>
      </main>

      <div class="quick-actions-bar">
        <button class="quick-action-btn btn-left" id="btn-choice-left" title="${card.left.label}">
          <span class="action-label">← ${card.left.label}</span>
        </button>
        <button class="quick-action-btn btn-right" id="btn-choice-right" title="${card.right.label}">
          <span class="action-label">${card.right.label} →</span>
        </button>
      </div>
    `;
  }

  private renderFooter(state: GameState): string {
    if (state.lastFeedback) return '';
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
    const openPedagogy = () => {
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

    // Choice buttons
    const btnLeft = document.getElementById('btn-choice-left');
    const btnRight = document.getElementById('btn-choice-right');
    if (btnLeft) btnLeft.addEventListener('click', () => this.triggerSwipe('left'));
    if (btnRight) btnRight.addEventListener('click', () => this.triggerSwipe('right'));

    // Swipe Card Pointer Events & Center Choice Overlay & Gauge Impacts
    this.cardEl = document.getElementById('swipe-card');
    const choiceOverlay = document.getElementById('choice-overlay');
    const choiceHeaderText = document.getElementById('choice-header-text');
    const choiceText = document.getElementById('choice-text');
    const centerChoiceCard = document.getElementById('center-choice-card-inner');

    const card: Card | undefined = state.deck[state.currentCardIndex];

    if (this.cardEl && card && !state.isGameOver && !state.isVictory) {
      const el = this.cardEl;

      el.addEventListener('pointerdown', (e: PointerEvent) => {
        this.isDragging = true;
        this.startX = e.clientX;
        el.setPointerCapture(e.pointerId);
        el.style.transition = 'none';
      });

      el.addEventListener('pointermove', (e: PointerEvent) => {
        if (!this.isDragging) return;
        const deltaX = e.clientX - this.startX;
        const deltaY = e.clientY - (e as any).clientY || 0;
        this.currentX = deltaX;
        this.currentY = deltaY;
        this.currentRot = deltaX * 0.08;

        el.style.transform = `translate(${this.currentX}px, ${this.currentY}px) rotate(${this.currentRot}deg)`;

        // Show/Hide Center Choice Overlay with choice text preview & gauge impact dots
        if (choiceOverlay && centerChoiceCard && choiceHeaderText && choiceText) {
          if (deltaX < -25) {
            choiceOverlay.style.display = 'block';
            centerChoiceCard.className = 'center-choice-card choice-left';
            choiceHeaderText.textContent = '← REFUSER / MODÉRER';
            choiceText.textContent = card.left.label;

            // Highlight impacted gauges for left choice
            this.impactedGauges = (Object.keys(card.left.effects) as GaugeId[]).filter(
              k => card.left.effects[k] !== 0
            );
          } else if (deltaX > 25) {
            choiceOverlay.style.display = 'block';
            centerChoiceCard.className = 'center-choice-card choice-right';
            choiceHeaderText.textContent = 'VALIDER / ENGAGER →';
            choiceText.textContent = card.right.label;

            // Highlight impacted gauges for right choice
            this.impactedGauges = (Object.keys(card.right.effects) as GaugeId[]).filter(
              k => card.right.effects[k] !== 0
            );
          } else {
            choiceOverlay.style.display = 'none';
            this.impactedGauges = [];
          }
          // Re-render header gauges with impact dots smoothly without full app reset
          const gaugesGridEl = document.querySelector('.gauges-grid');
          if (gaugesGridEl) {
            // We can update impact dots or re-render header partial
          }
        }
      });

      el.addEventListener('pointerup', (e: PointerEvent) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        el.releasePointerCapture(e.pointerId);

        if (choiceOverlay) choiceOverlay.style.display = 'none';
        this.impactedGauges = [];

        const threshold = 80;
        if (this.currentX < -threshold) {
          this.triggerSwipe('left');
        } else if (this.currentX > threshold) {
          this.triggerSwipe('right');
        } else {
          // Snap back with smooth transition
          el.style.transition = 'transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
          el.style.transform = 'translate(0px, 0px) rotate(0deg)';
        }
        this.currentX = 0;
        this.currentY = 0;
        this.currentRot = 0;
      });
    }
  }
}
