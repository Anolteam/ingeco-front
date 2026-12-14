import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ChevronDown, LogOut, Navigation, Scale, ShieldCheck, User } from 'lucide-react';
import type { ResolvedTheme, ThemePreference } from '../../hooks/useTheme';
import type { UserRead } from '../../types/auth';
import { Button, ThemeToggle } from '../ui';
import { DOCK_ITEMS, getActiveNavTab, type AppView, type PrimaryTabId } from './navigation';

export interface TopBarProps {
  activeView: AppView;
  isMobile: boolean;
  user: UserRead | null;
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  floating?: boolean;
  onCycleTheme: () => void;
  onSelectTab: (tab: PrimaryTabId) => void;
  onGoHome: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenChauffeurWorkspace: () => void;
  onOpenModeration?: () => void;
  onOpenPrivacy?: () => void;
  onLogout: () => void;
}

export function TopBar({
  activeView,
  isMobile,
  user,
  theme,
  resolvedTheme,
  floating = false,
  onCycleTheme,
  onSelectTab,
  onGoHome,
  onOpenAuth,
  onOpenProfile,
  onOpenChauffeurWorkspace,
  onOpenModeration,
  onOpenPrivacy,
  onLogout,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapperRef = useRef<HTMLDivElement | null>(null);
  const navButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasDriverWorkspace = user?.type_profil === 'chauffeur' || user?.type_profil === 'admin';
  const hasModerationWorkspace =
    user?.type_profil === 'moderateur' || user?.type_profil === 'admin';
  const activeTab = getActiveNavTab(activeView);
  const initials = user
    ? `${user.prenom.charAt(0)}${user.nom.charAt(0)}`.toUpperCase()
    : '';

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (menuWrapperRef.current && !menuWrapperRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleNavKeyDown = (index: number, event: ReactKeyboardEvent<HTMLButtonElement>) => {
    let targetIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      targetIndex = (index + 1) % DOCK_ITEMS.length;
    } else if (event.key === 'ArrowLeft') {
      targetIndex = (index - 1 + DOCK_ITEMS.length) % DOCK_ITEMS.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = DOCK_ITEMS.length - 1;
    }

    if (targetIndex !== null) {
      event.preventDefault();
      navButtonRefs.current[targetIndex]?.focus();
    }
  };

  const userControls = (
    <div className="flex items-center gap-2">
      <ThemeToggle theme={theme} resolvedTheme={resolvedTheme} onCycle={onCycleTheme} />

      {user ? (
        <>
          <div ref={menuWrapperRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-surface-100 py-1 pl-1.5 pr-3 text-xs font-semibold text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] sm:text-sm"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-300 text-xs font-bold text-ink"
              >
                {initials}
              </span>
              <span className="max-w-[110px] truncate sm:max-w-[180px]">
                {user.prenom} {user.nom} ({user.type_profil})
              </span>
              <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Menu utilisateur"
                className="absolute right-0 z-[var(--z-dropdown)] mt-2 w-56 rounded-[var(--card-radius)] border border-border bg-surface-100 p-1.5 shadow-soft"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProfile();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm font-semibold text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:bg-surface-200"
                >
                  <User size={16} strokeWidth={1.75} aria-hidden="true" className="text-brand" />
                  <span>Afficher le profil</span>
                </button>

                {hasDriverWorkspace && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenChauffeurWorkspace();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm font-semibold text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:bg-surface-200"
                  >
                    <Navigation size={16} strokeWidth={1.75} aria-hidden="true" className="text-brand" />
                    <span>Mon Espace Chauffeur</span>
                  </button>
                )}

                {hasModerationWorkspace && onOpenModeration && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenModeration();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm font-semibold text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:bg-surface-200"
                  >
                    <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" className="text-brand" />
                    <span>Espace modération</span>
                  </button>
                )}

                {onOpenPrivacy && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPrivacy();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm font-semibold text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:bg-surface-200"
                  >
                    <Scale size={16} strokeWidth={1.75} aria-hidden="true" className="text-brand" />
                    <span>Droits &amp; RGPD</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setMenuOpen(false);
              onLogout();
            }}
            aria-label="Déconnexion"
            className="min-h-[44px]"
          >
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden md:inline">Déconnexion</span>
          </Button>
        </>
      ) : (
        <>
          {onOpenPrivacy && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenPrivacy}
              aria-label="Droits RGPD et cookies"
              className="min-h-[44px]"
            >
              <Scale size={15} strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden lg:inline">RGPD</span>
            </Button>
          )}
          <Button variant="cta" size="sm" onClick={onOpenAuth} className="min-h-[44px]">
            <span className="hidden sm:inline">Connexion / Inscription</span>
            <span className="sm:hidden">Connexion</span>
          </Button>
        </>
      )}
    </div>
  );

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-modal)] focus:rounded-full focus:border focus:border-border focus:bg-surface-100 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink"
      >
        Aller au contenu principal
      </a>

      <header
        className={
          floating
            ? 'pointer-events-none fixed inset-x-0 top-0 z-[var(--z-sticky)] px-3 py-2.5 sm:px-5'
            : isMobile
              ? 'sticky top-0 z-[var(--z-sticky)] bg-surface-100/95 backdrop-blur-sm'
              : 'sticky top-0 z-[var(--z-sticky)] px-4 pt-3 sm:px-6'
        }
      >
        {!isMobile ? (
          <div className="pointer-events-auto mx-auto flex min-h-[60px] w-full max-w-6xl items-center justify-between gap-4 rounded-full bg-surface-100 px-5 py-2 shadow-soft">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Ingeco Territoires — Retour à l'accueil"
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-2 text-left text-xl font-bold tracking-tight text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              INGECO.
            </button>

            <nav aria-label="Navigation principale" className="flex items-center gap-1">
              {DOCK_ITEMS.map((item, index) => {
                const isActive = activeTab === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      navButtonRefs.current[index] = el;
                    }}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectTab(item.id)}
                    onKeyDown={(event) => handleNavKeyDown(index, event)}
                    className={[
                      'inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-sm',
                      'transition-[background-color,box-shadow,color] duration-[var(--transition-duration)] ease-[var(--transition-easing)]',
                      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                      isActive
                        ? 'bg-surface-100 font-semibold text-ink shadow-pill'
                        : 'font-normal text-ink-muted hover:bg-surface-200 hover:text-ink',
                    ].join(' ')}
                  >
                    <Icon size={17} strokeWidth={isActive ? 2 : 1.75} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {userControls}
          </div>
        ) : (
          <div className="mx-auto flex min-h-[52px] w-full max-w-5xl items-center justify-between gap-2 px-1 py-1">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Ingeco Territoires — Retour à l'accueil"
              className={[
                'inline-flex min-h-[44px] items-center rounded-full px-3.5 text-lg font-bold tracking-tight text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                floating ? 'pointer-events-auto bg-surface-100 shadow-soft' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              INGECO.
            </button>

            <div
              className={
                floating
                  ? 'pointer-events-auto rounded-full bg-surface-100 p-1 shadow-soft'
                  : ''
              }
            >
              {userControls}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
