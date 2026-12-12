import React from 'react';
import { X, Smartphone, Share2, PlusSquare, CheckCircle2, Download } from 'lucide-react';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  canPromptNative: boolean;
  onTriggerNativePrompt: () => void;
}

export const PwaInstallModal: React.FC<PwaInstallModalProps> = ({
  isOpen,
  onClose,
  canPromptNative,
  onTriggerNativePrompt
}) => {
  if (!isOpen) return null;

  const isIOS =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="pwa-install-modal-card" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="modal-header">
          <div className="modal-title-group">
            <h2 className="modal-title">Installer l'application</h2>
            <span className="pwa-modal-subtitle">Jouez en plein écran, même sans connexion</span>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Fermer">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body pwa-modal-body">
          {canPromptNative && (
            <div className="pwa-native-box">
              <p className="pwa-native-text">Votre navigateur permet une installation directe en un clic :</p>
              <button
                type="button"
                className="btn-primary pwa-install-action-btn"
                onClick={() => {
                  onTriggerNativePrompt();
                  onClose();
                }}
              >
                <Download size={18} />
                <span>Installer maintenant sur cet appareil</span>
              </button>
            </div>
          )}

          {isIOS ? (
            <div className="pwa-instructions-list">
              <h3 className="instructions-platform-title">
                <Smartphone size={18} />
                <span>Installation sur iPhone / iPad (Safari) :</span>
              </h3>

              <div className="pwa-step-item">
                <div className="pwa-step-num">1</div>
                <div className="pwa-step-content">
                  <p>
                    Dans Safari, appuyez sur le bouton de <strong>Partage</strong> en bas de l'écran.
                  </p>
                  <span className="pwa-step-sub"><Share2 size={16} /> Icône rectangle avec une flèche vers le haut</span>
                </div>
              </div>

              <div className="pwa-step-item">
                <div className="pwa-step-num">2</div>
                <div className="pwa-step-content">
                  <p>
                    Faites défiler le menu vers le bas et touchez <strong>« Sur l'écran d'accueil »</strong>.
                  </p>
                  <span className="pwa-step-sub"><PlusSquare size={16} /> Icône carré avec un +</span>
                </div>
              </div>

              <div className="pwa-step-item">
                <div className="pwa-step-num">3</div>
                <div className="pwa-step-content">
                  <p>
                    Touchez <strong>« Ajouter »</strong> en haut à droite. L'icône HGGSP Swipe apparaîtra sur votre écran d'accueil comme une application native.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="pwa-instructions-list">
              <h3 className="instructions-platform-title">
                <Smartphone size={18} />
                <span>Installation sur Android (Chrome) ou Ordinateur :</span>
              </h3>

              <div className="pwa-step-item">
                <div className="pwa-step-num">1</div>
                <div className="pwa-step-content">
                  <p>
                    Ouvrez le menu du navigateur (les <strong>trois petits points ⋮</strong> en haut à droite).
                  </p>
                </div>
              </div>

              <div className="pwa-step-item">
                <div className="pwa-step-num">2</div>
                <div className="pwa-step-content">
                  <p>
                    Sélectionnez <strong>« Installer l'application »</strong> ou <strong>« Ajouter à l'écran d'accueil »</strong>.
                  </p>
                </div>
              </div>

              <div className="pwa-step-item">
                <div className="pwa-step-num">3</div>
                <div className="pwa-step-content">
                  <p>
                    Confirmez l'installation. L'application sera accessible hors-ligne sans passer par le navigateur !
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="pwa-advantages-box">
            <div className="advantage-item">
              <CheckCircle2 size={16} className="adv-icon" />
              <span>Plein écran sans barre de recherche</span>
            </div>
            <div className="advantage-item">
              <CheckCircle2 size={16} className="adv-icon" />
              <span>Accès instantané depuis l'écran d'accueil</span>
            </div>
            <div className="advantage-item">
              <CheckCircle2 size={16} className="adv-icon" />
              <span>Fonctionne hors-ligne dans les transports ou en révision</span>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
