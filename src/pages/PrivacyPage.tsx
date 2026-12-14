import { useState, type FormEvent } from 'react';
import { ArrowLeft, Cookie, Download, ShieldCheck, Trash2 } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CheckboxField,
  TextField,
} from '../components/ui';
import type { PrivacyConsentState } from '../hooks/usePrivacyConsent';
import { authService } from '../services/authService';
import type { UserRead } from '../types/auth';

export interface PrivacyPageProps {
  user: UserRead | null;
  token: string | null;
  consent: PrivacyConsentState;
  onSavePreferences: (prefs: { geolocation: boolean; externalMaps: boolean }) => void;
  onClearLocation: () => void;
  onBack: () => void;
  onOpenAuth: () => void;
  onUserUpdated?: (user: UserRead) => void;
  onAccountDeleted?: () => void;
}

export function PrivacyPage({
  user,
  token,
  consent,
  onSavePreferences,
  onClearLocation,
  onBack,
  onOpenAuth,
  onUserUpdated,
  onAccountDeleted,
}: PrivacyPageProps) {
  const [geoEnabled, setGeoEnabled] = useState(consent.geolocation);
  const [mapsEnabled, setMapsEnabled] = useState(consent.externalMaps);
  const [prenom, setPrenom] = useState(user?.prenom ?? '');
  const [nom, setNom] = useState(user?.nom ?? '');
  const [telephone, setTelephone] = useState(user?.telephone ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveConsent = () => {
    onSavePreferences({ geolocation: geoEnabled, externalMaps: mapsEnabled });
    if (!geoEnabled) {
      onClearLocation();
    }
    setFeedback('Vos préférences cookies et traceurs ont bien été enregistrées.');
  };

  const handleExport = async () => {
    if (!token) return;
    try {
      setPending(true);
      setError(null);
      const data = await authService.exportMyData(token);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ingeco-donnees-rgpd-${data.profile.id_utilisateur}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setFeedback('Export JSON de vos données personnelles téléchargé (Articles 15 & 20 RGPD).');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Impossible d'exporter vos données.");
    } finally {
      setPending(false);
    }
  };

  const handleRectify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    try {
      setPending(true);
      setError(null);
      const updated = await authService.updateMe(token, {
        prenom: prenom.trim(),
        nom: nom.trim(),
        telephone: telephone.trim() || null,
      });
      onUserUpdated?.(updated);
      setFeedback('Vos informations personnelles ont été rectifiées (Article 16 RGPD).');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la rectification.');
    } finally {
      setPending(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!token) return;
    try {
      setPending(true);
      setError(null);
      await authService.deleteMe(token);
      onClearLocation();
      onAccountDeleted?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression du compte.');
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      data-slot="privacy-rgpd-page"
      aria-labelledby="rgpd-heading"
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 id="rgpd-heading" className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Droits des utilisateurs, RGPD &amp; Cookies
          </h1>
          <p className="typo-body-small text-ink-muted">
            Transparence sur vos données personnelles, suivi en direct des chauffeurs et
            gestion des traceurs.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Retour
        </Button>
      </div>

      {feedback && (
        <AlertBanner tone="success" onDismiss={() => setFeedback(null)}>
          {feedback}
        </AlertBanner>
      )}
      {error && (
        <AlertBanner tone="danger" title="Erreur" onDismiss={() => setError(null)}>
          {error}
        </AlertBanner>
      )}

      {/* 1. Gestion des cookies & traceurs */}
      <Card surface="100" padding="lg" className="space-y-4">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Cookie size={18} strokeWidth={1.75} className="text-brand" aria-hidden="true" />
              Gestion des cookies et traceurs locaux
            </CardTitle>
            <Badge tone={consent.decided ? 'success' : 'neutral'}>
              {consent.decided ? 'Préférences enregistrées' : 'En attente de choix'}
            </Badge>
          </div>
          <CardDescription>
            Aucun cookie publicitaire ni de profilage n&apos;est utilisé sur INGECO Territoires.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-[var(--radius-sm)] border border-border bg-surface-200 p-3 text-xs text-ink-muted space-y-1">
            <p className="font-semibold text-ink">
              Stockages strictement nécessaires (toujours actifs — Art. 6.1.b / exemption CNIL)
            </p>
            <p>
              <code>ingeco_access_token</code> (sessionStorage, durée de session) ·{' '}
              <code>ingeco_theme</code> (thème clair/sombre) ·{' '}
              <code>ingeco_privacy_consent</code> (preuve de votre choix cookies).
            </p>
          </div>

          <div className="space-y-2 rounded-[var(--radius-sm)] border border-border p-3">
            <CheckboxField
              id="rgpd-geo-toggle"
              label="Géolocalisation locale de l'appareil (uniquement via GPS/système pour le rayon 15 km — conservée 30 min max en sessionStorage, jamais par IP)"
              checked={geoEnabled}
              onChange={setGeoEnabled}
            />
            <CheckboxField
              id="rgpd-maps-toggle"
              label="Cartographie & calcul d'itinéraire tiers (OpenStreetMap/CARTO, API BAN, OSRM)"
              checked={mapsEnabled}
              onChange={setMapsEnabled}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="cta" size="sm" onClick={handleSaveConsent}>
              Enregistrer mes préférences
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClearLocation();
                setFeedback('Position locale effacée de la session.');
              }}
            >
              Effacer ma position locale
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. Garanties RGPD du suivi en direct & géolocalisation */}
      <Card surface="100" padding="lg" className="space-y-3">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck size={18} strokeWidth={1.75} className="text-brand" aria-hidden="true" />
            Conformité RGPD du suivi en direct des chauffeurs &amp; services
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-ink-muted">
          <p>
            • <strong className="text-ink">Suivi GPS en direct (Chauffeurs) :</strong> activé
            uniquement sur consentement explicite du chauffeur (case à cocher opt-in avant partage)
            et exclusivement pendant une course au statut <code>confirmee</code> ou{' '}
            <code>en_cours</code>. Les coordonnées sont conservées uniquement en mémoire vive (RAM)
            avec une expiration automatique de 15 minutes (TTL), purgées immédiatement à la fin ou
            à l&apos;annulation de la course ou lors du retrait du consentement via{' '}
            <code>DELETE /api/v1/mobilite/chauffeur/courses/&#123;id&#125;/position</code>.
          </p>
          <p>
            • <strong className="text-ink">Restriction stricte d&apos;accès :</strong> seul
            l&apos;usager ayant réservé la course, le chauffeur assigné et l&apos;administrateur
            peuvent consulter le suivi en direct.
          </p>
          <p>
            • <strong className="text-ink">Propositions de points d&apos;intérêt &amp; rôles :</strong>{' '}
            tout compte créé publiquement est limité au rôle <code>usager</code> (principe de moindre
            privilège). Les demandes d&apos;évolution vers <code>chauffeur</code> ou{' '}
            <code>partenaire</code> ainsi que les points d&apos;intérêt proposés sont validés par
            un modérateur.
          </p>
          <p>
            • <strong className="text-ink">Durées de conservation &amp; DPO :</strong> données de
            compte conservées tant que le compte est actif (purge à la suppression) ; démarches
            conservées 24 mois maximum. Contact DPO :{' '}
            <strong>dpo@ingeco-territoires.fr</strong> (réponse sous 1 mois — réclamation possible
            auprès de la <strong>CNIL</strong> sur https://www.cnil.fr).
          </p>
        </CardContent>
      </Card>

      {/* 3. Exercer mes droits Art. 15-22 */}
      <Card surface="100" padding="lg" className="space-y-4">
        <CardHeader>
          <CardTitle>Exercer vos droits (Articles 15 à 22 du RGPD)</CardTitle>
          <CardDescription>
            Accès, portabilité (JSON), rectification et effacement (droit à l&apos;oubli).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!user || !token ? (
            <div className="space-y-2 rounded-[var(--radius-sm)] border border-border bg-surface-200 p-4">
              <p className="text-xs text-ink-muted">
                Connectez-vous pour télécharger vos données personnelles, modifier vos informations
                ou supprimer votre compte en autonomie.
              </p>
              <Button variant="cta" size="sm" onClick={onOpenAuth}>
                Se connecter
              </Button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-border bg-surface-200 p-3">
                <div>
                  <p className="text-xs font-semibold text-ink">
                    Droit d&apos;accès &amp; portabilité (Art. 15 &amp; 20)
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    Téléchargez l&apos;ensemble de votre profil, démarches, favoris, demandes de
                    rôle et propositions au format JSON.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  loading={pending}
                  onClick={() => void handleExport()}
                >
                  <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                  Télécharger mes données (JSON)
                </Button>
              </div>

              <form
                onSubmit={(e) => void handleRectify(e)}
                className="grid grid-cols-1 gap-3 rounded-[var(--radius-sm)] border border-border p-3 sm:grid-cols-3"
              >
                <p className="text-xs font-semibold text-ink sm:col-span-3">
                  Droit de rectification (Art. 16)
                </p>
                <TextField
                  id="rgpd-prenom"
                  label="Prénom"
                  required
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                />
                <TextField
                  id="rgpd-nom"
                  label="Nom"
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                />
                <TextField
                  id="rgpd-tel"
                  label="Téléphone"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                />
                <div className="sm:col-span-3">
                  <Button type="submit" variant="secondary" size="sm" loading={pending}>
                    Enregistrer la rectification
                  </Button>
                </div>
              </form>

              <div className="space-y-2 rounded-[var(--radius-sm)] border border-danger/40 bg-danger/5 p-3">
                <p className="text-xs font-semibold text-danger">
                  Droit à l&apos;effacement / Droit à l&apos;oubli (Art. 17)
                </p>
                <p className="text-[11px] text-ink-muted">
                  Supprime définitivement votre compte, vos favoris et votre historique de démarches.
                </p>
                {!confirmDelete ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                    Supprimer mon compte
                  </Button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      loading={pending}
                      onClick={() => void handleDeleteAccount()}
                      className="bg-danger text-white hover:bg-danger/90"
                    >
                      Confirmer la suppression définitive
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Annuler
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
