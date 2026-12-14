import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { FIGMA_ASSETS } from '../assets/figma';
import {
  AlertBanner,
  Button,
  CheckboxField,
  SegmentedControl,
  TextField,
  ThemeToggle,
} from '../components/ui';
import type { ResolvedTheme, ThemePreference } from '../hooks/useTheme';
import { authService } from '../services/authService';
import type {
  LoginCredentialsDTO,
  OAuthProviderId,
  OAuthProviderInfo,
  RegisterUserDTO,
} from '../types/auth';

type AuthMode = 'login' | 'register';

interface SocialProviderItem {
  id: OAuthProviderId;
  label: string;
  icon: string;
  defaultEnvVars: string[];
  defaultNote?: string;
}

const SOCIAL_PROVIDERS: readonly SocialProviderItem[] = [
  {
    id: 'google',
    label: 'Google',
    icon: FIGMA_ASSETS.iconGoogle,
    defaultEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  },
  {
    id: 'indeed',
    label: 'Indeed',
    icon: FIGMA_ASSETS.iconIndeed,
    defaultEnvVars: ['INDEED_CLIENT_ID', 'INDEED_CLIENT_SECRET'],
    defaultNote: 'Requiert une application partenaire approuvée par Indeed Developer.',
  },
  {
    id: 'france_identite',
    label: 'France Identité',
    icon: FIGMA_ASSETS.iconFranceIdentite,
    defaultEnvVars: ['FRANCE_IDENTITE_CLIENT_ID', 'FRANCE_IDENTITE_CLIENT_SECRET'],
    defaultNote: 'Requiert une habilitation FranceConnect / FranceConnect+ (DINUM).',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    icon: FIGMA_ASSETS.iconLinkedIn,
    defaultEnvVars: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
  },
];

export interface AuthPageProps {
  loading: boolean;
  error: string | null;
  successMessage: string | null;
  returnLabel: string;
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  onCycleTheme: () => void;
  onReturn: () => void;
  onLogin: (credentials: LoginCredentialsDTO) => Promise<void>;
  onRegister: (data: RegisterUserDTO) => Promise<void>;
  onModeChange?: () => void;
  onOAuthRedirect?: (url: string) => void;
  onOpenPrivacy?: () => void;
}

export function AuthPage({
  loading,
  error,
  successMessage,
  returnLabel,
  theme,
  resolvedTheme,
  onCycleTheme,
  onReturn,
  onLogin,
  onRegister,
  onModeChange,
  onOAuthRedirect,
  onOpenPrivacy,
}: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [consentement, setConsentement] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);
  const [oauthProviders, setOauthProviders] = useState<Record<string, OAuthProviderInfo>>({});
  const [oauthPending, setOauthPending] = useState<OAuthProviderId | null>(null);

  useEffect(() => {
    if (typeof authService.getOAuthProviders !== 'function') return;
    let cancelled = false;
    authService
      .getOAuthProviders()
      .then((list) => {
        if (cancelled) return;
        const nextMap: Record<string, OAuthProviderInfo> = {};
        for (const item of list) {
          nextMap[item.id] = item;
        }
        setOauthProviders(nextMap);
      })
      .catch(() => {
        // Silently retain fallback provider metadata when backend lookup is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOAuthClick = async (provider: SocialProviderItem) => {
    setLocalError(null);
    setSocialNotice(null);
    const serverInfo = oauthProviders[provider.id];
    const configured = serverInfo?.configured ?? false;

    if (!configured) {
      const envList = (serverInfo?.required_env_vars ?? provider.defaultEnvVars).join(' et ');
      const note = serverInfo?.availability_note ?? provider.defaultNote;
      setSocialNotice(
        `La connexion et l'inscription via ${provider.label} sont prêtes (OAuth 2.0 / OIDC). Configurez ${envList} dans back/.env pour l'activer.${note ? ` ${note}` : ''}`,
      );
      return;
    }

    try {
      setOauthPending(provider.id);
      const result = await authService.getOAuthAuthorizeUrl(provider.id, {
        mode,
        typeProfil: 'usager',
        frontendOrigin: window.location.origin,
      });
      if (onOAuthRedirect) {
        onOAuthRedirect(result.authorization_url);
      } else {
        window.location.assign(result.authorization_url);
      }
    } catch (err: unknown) {
      setLocalError(
        err instanceof Error
          ? err.message
          : `Impossible de démarrer l'authentification ${provider.label}.`,
      );
    } finally {
      setOauthPending(null);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setLocalError(null);
    setSocialNotice(null);
    onModeChange?.();
  };

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    setSocialNotice(null);
    await onLogin({ email: loginEmail.trim(), mot_de_passe: loginPassword });
  };

  const handleRegisterSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    setSocialNotice(null);
    if (!consentement) {
      setLocalError(
        'Merci de cocher votre accord sur la politique de confidentialité pour créer votre compte.',
      );
      return;
    }
    await onRegister({
      prenom: prenom.trim(),
      nom: nom.trim(),
      email: registerEmail.trim(),
      mot_de_passe: registerPassword,
      type_profil: 'usager',
      consentement_rgpd: consentement,
    });
    setLoginEmail(registerEmail.trim());
    setMode('login');
  };

  const displayedError = localError ?? error;

  return (
    <div className="relative min-h-dvh bg-surface-100 text-ink lg:flex lg:flex-col lg:justify-center lg:bg-surface-200">
      {/* Fond paysage 3D desktop Figma */}
      <img
        src={FIGMA_ASSETS.authDesktopBg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden h-full w-full object-cover opacity-90 dark:opacity-25 lg:block"
      />

      {/* Barre flottante Retour & Thème */}
      <header className="fixed inset-x-0 top-0 z-[var(--z-sticky)] px-4 py-3 sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onReturn}
            className="min-h-[44px] shadow-soft"
          >
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{returnLabel}</span>
          </Button>
          <div className="rounded-full shadow-soft">
            <ThemeToggle theme={theme} resolvedTheme={resolvedTheme} onCycle={onCycleTheme} />
          </div>
        </div>
      </header>

      {/* Visuel 3D mobile en tête d'écran (Phone - Auth) */}
      <div className="relative h-64 w-full overflow-hidden bg-surface-tint sm:h-80 lg:hidden">
        <img
          src={FIGMA_ASSETS.authMobileHero}
          alt="Territoire de Seine-Saint-Denis"
          className="h-full w-full object-cover"
        />
      </div>

      {/* Carte Auth responsive : feuille arrondie mobile / carte 2 colonnes desktop */}
      <main className="relative z-10 -mt-8 w-full flex-1 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:px-6 lg:py-16">
        <div className="min-h-[calc(100dvh-14rem)] rounded-t-[var(--radius-lg)] bg-surface-100 p-6 shadow-soft sm:p-8 lg:grid lg:min-h-0 lg:w-full lg:max-w-4xl lg:grid-cols-2 lg:overflow-hidden lg:rounded-[var(--radius-lg)] lg:p-0">
          {/* Illustration gauche (desktop uniquement) */}
          <div className="hidden bg-surface-tint lg:block">
            <img
              src={FIGMA_ASSETS.authDesktopCard}
              alt="Communauté INGECO Seine-Saint-Denis"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Formulaire droite */}
          <div className="mx-auto flex w-full max-w-md flex-col justify-center space-y-5 lg:p-8">
            <div className="space-y-1.5 text-center">
              <h1 className="text-3xl font-bold tracking-tight text-ink">Bienvenue !</h1>
              <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">
                Accédez à vos services, offres d&apos;emploi, formations et trajets solidaires en
                Seine-Saint-Denis.
              </p>
            </div>

            <SegmentedControl
              ariaLabel="Choisir entre connexion et création de compte"
              value={mode}
              onChange={switchMode}
              className="justify-center"
              options={[
                { value: 'login', label: 'Connexion' },
                { value: 'register', label: 'Créer un compte' },
              ]}
            />

            {displayedError && (
              <AlertBanner tone="danger" title="Vérification requise">
                {displayedError}
              </AlertBanner>
            )}

            {successMessage && <AlertBanner tone="success">{successMessage}</AlertBanner>}
            {socialNotice && <AlertBanner tone="info">{socialNotice}</AlertBanner>}

            {mode === 'login' ? (
              <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4">
                <h2 className="sr-only">Connexion</h2>
                <TextField
                  id="login-email"
                  type="email"
                  label="Email de connexion"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="prenom.nom@exemple.fr"
                />
                <TextField
                  id="login-password"
                  type="password"
                  label="Mot de passe de connexion"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
                <Button type="submit" variant="cta" size="lg" fullWidth loading={loading}>
                  Se connecter
                </Button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleRegisterSubmit(e)} className="space-y-3.5">
                <h2 className="sr-only">Créer un compte</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TextField
                    id="register-prenom"
                    label="Prénom"
                    required
                    value={prenom}
                    onChange={(e) => setPrenom(e.target.value)}
                  />
                  <TextField
                    id="register-nom"
                    label="Nom"
                    required
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                  />
                </div>
                <TextField
                  id="register-email"
                  type="email"
                  label="Email d'inscription"
                  required
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                />
                <TextField
                  id="register-password"
                  type="password"
                  label="Mot de passe d'inscription"
                  required
                  hint="8 caractères minimum avec majuscule, minuscule, chiffre et caractère spécial."
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                />
                <div className="rounded-[var(--radius-sm)] border border-border bg-surface-200/70 px-3 py-2 text-xs leading-relaxed text-ink-muted">
                  Toute inscription crée un compte <strong className="text-ink">Usager</strong>.
                  Vous pourrez ensuite demander à devenir{' '}
                  <strong className="text-ink">Chauffeur solidaire</strong> ou{' '}
                  <strong className="text-ink">Partenaire</strong> depuis votre profil{' '}
                  <strong className="text-ink">Mon espace</strong>.
                </div>
                <CheckboxField
                  id="register-rgpd"
                  label="J'accepte la politique de confidentialité pour le suivi de mes démarches."
                  checked={consentement}
                  onChange={setConsentement}
                  required
                />
                <Button type="submit" variant="cta" size="lg" fullWidth loading={loading}>
                  S&apos;inscrire
                </Button>
              </form>
            )}

            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs font-light text-ink-muted">ou continuez avec</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {SOCIAL_PROVIDERS.map((provider) => {
                  const isConfigured = oauthProviders[provider.id]?.configured ?? false;
                  return (
                    <button
                      key={provider.id}
                      type="button"
                      aria-label={`Continuer avec ${provider.label}`}
                      disabled={oauthPending === provider.id || loading}
                      onClick={() => void handleOAuthClick(provider)}
                      className="flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-border bg-surface-100 px-3 py-2 text-xs font-medium text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                    >
                      <img
                        src={provider.icon}
                        alt=""
                        className="h-4 w-4 shrink-0 object-contain"
                      />
                      <span className="truncate">{provider.label}</span>
                      {isConfigured && (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="text-center text-xs text-ink-muted">
                {mode === 'login' ? (
                  <>
                    Vous n&apos;avez pas de compte ?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-semibold text-brand underline underline-offset-2 hover:text-brand-hover"
                    >
                      Inscrivez-vous
                    </button>
                  </>
                ) : (
                  <>
                    Vous avez déjà un compte ?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-brand underline underline-offset-2 hover:text-brand-hover"
                    >
                      Se connecter
                    </button>
                  </>
                )}
              </p>

              {onOpenPrivacy && (
                <p className="text-center text-xs text-ink-muted">
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="font-medium text-ink underline underline-offset-2 hover:text-brand"
                  >
                    Consulter mes droits RGPD &amp; cookies
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
