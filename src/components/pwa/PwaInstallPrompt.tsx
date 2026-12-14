import { useState } from 'react';
import { Download, PlusSquare, Share, ShieldCheck, Smartphone, X } from 'lucide-react';
import { Button, Card } from '../ui';

export interface PwaInstallPromptProps {
  canPromptNative: boolean;
  canShowIosGuide: boolean;
  dismissed: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onDismiss: () => void;
}

function isLocalLanHostname(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return (
    /^192\.168\./.test(host) ||
    /^10\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

export function PwaInstallPrompt({
  canPromptNative,
  canShowIosGuide,
  dismissed,
  onPromptInstall,
  onDismiss,
}: PwaInstallPromptProps) {
  const [iosModalOpen, setIosModalOpen] = useState(false);

  if (dismissed || (!canPromptNative && !canShowIosGuide)) {
    return null;
  }

  const showLocalCertLink = isLocalLanHostname();

  return (
    <>
      <div
        role="region"
        aria-label="Installer l'application INGECO"
        className="pointer-events-none fixed inset-x-3 bottom-[154px] z-[var(--z-dropdown)] sm:inset-x-5 lg:bottom-5 lg:left-auto lg:right-5 lg:w-96"
      >
        <Card
          surface="100"
          padding="sm"
          className="pointer-events-auto flex items-center gap-3 border border-brand/30 shadow-soft"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Smartphone size={20} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">Installer INGECO</p>
            <p className="truncate text-xs text-ink-muted">
              {canPromptNative
                ? "Accès direct depuis l'écran d'accueil"
                : "Ajoutez l'app sur votre écran d'accueil"}
            </p>
          </div>
          {canPromptNative ? (
            <Button
              variant="cta"
              size="sm"
              onClick={() => void onPromptInstall()}
              className="shrink-0"
            >
              <Download size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Installer</span>
            </Button>
          ) : (
            <Button
              variant="cta"
              size="sm"
              onClick={() => setIosModalOpen(true)}
              className="shrink-0"
            >
              <Download size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Installer sur iOS</span>
            </Button>
          )}
          <button
            type="button"
            aria-label="Fermer la bannière d'installation"
            onClick={onDismiss}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-200 hover:text-ink"
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </Card>
      </div>

      {iosModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center bg-ink/45 p-4 backdrop-blur-xs sm:items-center"
        >
          <Card surface="100" padding="lg" className="w-full max-w-md space-y-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 id="ios-install-title" className="text-lg font-bold text-ink">
                  Installer INGECO sur iPhone / iPad
                </h2>
                <p className="text-xs text-ink-muted">
                  Sur iOS, l&apos;installation s&apos;effectue directement depuis Safari en 3 étapes :
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer les instructions iOS"
                onClick={() => setIosModalOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-200 hover:text-ink"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <ol className="space-y-3 text-sm text-ink">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                  1
                </span>
                <span>
                  Appuyez sur le bouton{' '}
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Share size={14} strokeWidth={2} aria-hidden="true" />
                    Partager
                  </span>{' '}
                  en bas (ou en haut) de Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                  2
                </span>
                <span>
                  Sélectionnez{' '}
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <PlusSquare size={14} strokeWidth={2} aria-hidden="true" />
                    Sur l&apos;écran d&apos;accueil
                  </span>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                  3
                </span>
                <span>
                  Validez en haut à droite avec <strong>Ajouter</strong> : l&apos;icône INGECO
                  apparaît sur votre téléphone.
                </span>
              </li>
            </ol>

            {showLocalCertLink && (
              <div className="rounded-md border border-border bg-surface-200 p-3 text-xs text-ink-muted space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-ink">
                  <ShieldCheck size={15} strokeWidth={1.75} className="text-brand" aria-hidden="true" />
                  Réseau local (HTTPS)
                </p>
                <p>
                  Pour une confiance SSL complète sur réseau local (PWA &amp; GPS), vous pouvez
                  télécharger le certificat racine local :
                </p>
                <a
                  href="/certs/ingeco-local-ca.crt"
                  download="ingeco-local-ca.crt"
                  className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                >
                  <Download size={13} strokeWidth={1.75} aria-hidden="true" />
                  Télécharger ingeco-local-ca.crt
                </a>
              </div>
            )}

            <Button variant="cta" fullWidth onClick={() => setIosModalOpen(false)}>
              Compris
            </Button>
          </Card>
        </div>
      )}
    </>
  );
}
