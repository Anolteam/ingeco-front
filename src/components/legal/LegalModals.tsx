import { useEffect, useId, useRef, type MouseEvent } from 'react';

export type LegalModalType = 'mentions' | 'confidentialite' | null;

export interface LegalDialogProps {
  activeModal: LegalModalType;
  onClose: () => void;
}

interface LegalSectionContent {
  heading: string;
  paragraphs: readonly string[];
}

interface LegalDocumentContent {
  title: string;
  subtitle: string;
  sections: readonly LegalSectionContent[];
}

const LEGAL_DOCUMENTS: Record<Exclude<LegalModalType, null>, LegalDocumentContent> = {
  mentions: {
    title: 'Mentions légales',
    subtitle: 'Informations réglementaires — Plateforme INGECO CONNECT',
    sections: [
      {
        heading: 'Éditeur de la plateforme',
        paragraphs: [
          "INGECO CONNECT est éditée par INGECO TERRITOIRES, structure d'accompagnement professionnel, social et numérique intervenant sur le territoire de la Seine-Saint-Denis (93), France.",
          'Contact éditorial et support usagers : contact@ingeco-territoires.fr',
        ],
      },
      {
        heading: 'Objet du service et accessibilité',
        paragraphs: [
          "La plateforme facilite l'accès aux offres d'emploi, aux formations, aux ateliers, aux démarches d'insertion et aux services de mobilité solidaire en Seine-Saint-Denis.",
          'Le service est conçu selon les principes du Facile à Lire et à Comprendre (FALC) et vise la conformité RGAA / WCAG 2.2 AA.',
        ],
      },
      {
        heading: 'Hébergement et propriété intellectuelle',
        paragraphs: [
          'Les contenus, marques et ressources pédagogiques publiés sur INGECO CONNECT demeurent la propriété de leurs auteurs et partenaires territoriaux respectifs.',
        ],
      },
    ],
  },
  confidentialite: {
    title: 'Politique de confidentialité (RGPD)',
    subtitle: 'Protection de vos données personnelles et exercice de vos droits',
    sections: [
      {
        heading: 'Responsable du traitement',
        paragraphs: [
          'Les données collectées sur INGECO CONNECT sont traitées sous la responsabilité de INGECO TERRITOIRES (Seine-Saint-Denis, 93), joignable à l’adresse dpo@ingeco-territoires.fr.',
        ],
      },
      {
        heading: 'Finalités et base légale',
        paragraphs: [
          'Vos données (identité, coordonnées, commune de résidence, statut, centres d’intérêt, profil usager ou chauffeur, favoris et démarches) sont utilisées uniquement pour créer votre compte, personnaliser votre accompagnement et assurer le suivi de vos démarches.',
          'Le traitement repose sur votre consentement explicite recueilli lors de l’inscription (RGPD art. 6.1.a) et sur la fourniture du service demandé.',
        ],
      },
      {
        heading: 'Durée de conservation',
        paragraphs: [
          'Vos données personnelles sont conservées pendant toute la durée d’activité de votre compte, puis supprimées sous 30 jours maximum en cas de clôture ou après 24 mois d’inactivité.',
        ],
      },
      {
        heading: 'Vos droits (accès, rectification et droit à l’effacement)',
        paragraphs: [
          'Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez d’un droit d’accès, de rectification, de portabilité, de limitation et d’effacement (suppression définitive) de vos données.',
          'Vous pouvez modifier votre profil ou supprimer définitivement votre compte à tout moment depuis « Mon espace personnel », ou contacter dpo@ingeco-territoires.fr. Vous pouvez également saisir la CNIL en cas de réclamation.',
        ],
      },
    ],
  },
};

export function LegalDialog({ activeModal, onClose }: LegalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closingFromPropRef = useRef(false);
  const titleId = useId();
  const documentContent = activeModal ? LEGAL_DOCUMENTS[activeModal] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (activeModal) {
      if (!dialog.open) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        dialog.showModal();
      }
      closeButtonRef.current?.focus();
      return;
    }

    if (dialog.open) {
      closingFromPropRef.current = true;
      dialog.close();
      closingFromPropRef.current = false;
      if (previousFocusRef.current && previousFocusRef.current.isConnected) {
        previousFocusRef.current.focus();
      }
      previousFocusRef.current = null;
    }
  }, [activeModal]);

  useEffect(() => {
    if (!activeModal) {
      return;
    }

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeModal, onClose]);

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  const handleDialogClose = () => {
    if (!closingFromPropRef.current && activeModal !== null) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      hidden={!activeModal}
      aria-labelledby={titleId}
      aria-modal="true"
      onClick={handleBackdropClick}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={handleDialogClose}
      className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-900/60"
    >
      {documentContent && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h2 id={titleId} className="text-xl font-bold text-slate-900">
                {documentContent.title}
              </h2>
              <p className="mt-1 text-sm text-slate-500">{documentContent.subtitle}</p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Fermer la fenêtre légale"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Fermer
            </button>
          </div>

          <div className="space-y-5 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-slate-700">
            {documentContent.sections.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h3 className="text-base font-semibold text-slate-900">{section.heading}</h3>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>
            ))}
          </div>

          <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              J&apos;ai compris
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
