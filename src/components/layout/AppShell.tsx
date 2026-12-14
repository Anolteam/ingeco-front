import type { ReactNode } from 'react';
import { useIsMobile } from '../../hooks/useIsMobile';
import type { ResolvedTheme, ThemePreference } from '../../hooks/useTheme';
import type { UserRead } from '../../types/auth';
import { BottomDock } from './BottomDock';
import { TopBar } from './TopBar';
import type { AppView, PrimaryTabId } from './navigation';

export interface AppShellProps {
  activeView: AppView;
  user: UserRead | null;
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  onCycleTheme: () => void;
  onSelectTab: (tab: PrimaryTabId) => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenChauffeurWorkspace: () => void;
  onOpenModeration?: () => void;
  onOpenPrivacy?: () => void;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({
  activeView,
  user,
  theme,
  resolvedTheme,
  onCycleTheme,
  onSelectTab,
  onOpenAuth,
  onOpenProfile,
  onOpenChauffeurWorkspace,
  onOpenModeration,
  onOpenPrivacy,
  onLogout,
  children,
}: AppShellProps) {
  const isMobile = useIsMobile();
  const fullScreenMap =
    activeView === 'accueil' ||
    activeView === 'mobilite' ||
    activeView === 'espace-chauffeur';

  return (
    <div className="min-h-dvh bg-surface-100 text-ink">
      {(!isMobile || !fullScreenMap) && (
        <TopBar
          activeView={activeView}
          isMobile={isMobile}
          user={user}
          theme={theme}
          resolvedTheme={resolvedTheme}
          floating={fullScreenMap}
          onCycleTheme={onCycleTheme}
          onSelectTab={onSelectTab}
          onGoHome={() => onSelectTab('accueil')}
          onOpenAuth={onOpenAuth}
          onOpenProfile={onOpenProfile}
          onOpenChauffeurWorkspace={onOpenChauffeurWorkspace}
          onOpenModeration={onOpenModeration}
          onOpenPrivacy={onOpenPrivacy}
          onLogout={onLogout}
        />
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className={
          fullScreenMap
            ? 'relative h-dvh w-screen overflow-hidden focus:outline-none'
            : 'mx-auto w-full max-w-6xl px-4 pb-28 pt-5 focus:outline-none sm:px-6 lg:pb-12 lg:pt-8'
        }
      >
        {children}
      </main>

      {isMobile && <BottomDock activeView={activeView} onSelectTab={onSelectTab} />}
    </div>
  );
}
