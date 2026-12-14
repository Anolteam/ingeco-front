import { useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import {
  RETURN_LABELS,
  type AppView,
  type PrimaryTabId,
  type ServiceSubId,
} from './components/layout/navigation';
import { CookieConsentBanner } from './components/privacy/CookieConsentBanner';
import { PwaInstallPrompt } from './components/pwa/PwaInstallPrompt';
import { useAuth } from './hooks/useAuth';
import { useDemarches } from './hooks/useDemarches';
import { useFavoris } from './hooks/useFavoris';
import { useMobiliteCatalog } from './hooks/useMobiliteCatalog';
import { useOffers } from './hooks/useOffers';
import { usePrivacyConsent } from './hooks/usePrivacyConsent';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useTheme } from './hooks/useTheme';
import { useUserLocation } from './hooks/useUserLocation';
import { AgendaPage } from './pages/AgendaPage';
import { AuthPage } from './pages/AuthPage';
import { ChauffeurWorkspacePage } from './pages/ChauffeurWorkspacePage';
import { EmploiPage } from './pages/EmploiPage';
import { MobilitePage } from './pages/MobilitePage';
import { ModerationPage } from './pages/ModerationPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ProfilePage } from './pages/ProfilePage';
import { ServicesPage } from './pages/ServicesPage';

export function App() {
  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('oauth_error')) return 'auth';
    }
    return 'accueil';
  });
  const [lastTab, setLastTab] = useState<PrimaryTabId>('accueil');
  const [pendingProfileAfterAuth, setPendingProfileAfterAuth] = useState(false);
  const [activeService, setActiveService] = useState<ServiceSubId | null>(null);

  const { theme, resolvedTheme, cycleTheme } = useTheme();
  const pwaInstall = usePwaInstall();
  const { offers, loading: offersLoading, error: offersError, addOffer, editOffer, removeOffer } =
    useOffers();
  const {
    user,
    token,
    loading: authLoading,
    error: authError,
    successMessage: authSuccess,
    login,
    register,
    logout,
    updateUserProfileState,
    clearFeedback,
  } = useAuth();
  const privacyConsent = usePrivacyConsent();
  const { demarches, submitDemarche } = useDemarches(token);
  const { favoris, isFavorite, toggleFavorite } = useFavoris(token);
  const userLocation = useUserLocation({
    autoLocate: privacyConsent.consent.geolocation,
  });
  const mobiliteCatalog = useMobiliteCatalog(token);

  const effectiveView: AppView =
    !user &&
    (activeView === 'profil' ||
      activeView === 'espace-chauffeur' ||
      activeView === 'moderation')
      ? 'auth'
      : activeView;

  const selectTab = (tab: PrimaryTabId) => {
    clearFeedback();
    setActiveService(null);
    if (tab === 'profil' && !user) {
      setPendingProfileAfterAuth(true);
      setActiveView('auth');
      return;
    }
    setPendingProfileAfterAuth(false);
    setLastTab(tab);
    setActiveView(tab);
  };

  const openAuth = () => {
    clearFeedback();
    setPendingProfileAfterAuth(false);
    setActiveView('auth');
  };

  if (effectiveView === 'auth') {
    return (
      <AuthPage
        loading={authLoading}
        error={authError}
        successMessage={authSuccess}
        returnLabel={RETURN_LABELS[lastTab]}
        theme={theme}
        resolvedTheme={resolvedTheme}
        onCycleTheme={cycleTheme}
        onReturn={() => {
          clearFeedback();
          setPendingProfileAfterAuth(false);
          setActiveView(lastTab);
        }}
        onLogin={async (credentials) => {
          await login(credentials);
          setActiveView(pendingProfileAfterAuth ? 'profil' : lastTab);
          setPendingProfileAfterAuth(false);
        }}
        onRegister={async (data) => {
          await register(data);
        }}
        onModeChange={clearFeedback}
        onOpenPrivacy={() => {
          clearFeedback();
          setActiveView('droits-rgpd');
        }}
      />
    );
  }

  return (
    <AppShell
      activeView={effectiveView}
      user={user}
      theme={theme}
      resolvedTheme={resolvedTheme}
      onCycleTheme={cycleTheme}
      onSelectTab={selectTab}
      onOpenAuth={openAuth}
      onOpenProfile={() => {
        clearFeedback();
        setActiveView('profil');
      }}
      onOpenChauffeurWorkspace={() => {
        clearFeedback();
        setActiveView('espace-chauffeur');
      }}
      onOpenModeration={() => {
        clearFeedback();
        setActiveView('moderation');
      }}
      onOpenPrivacy={() => {
        clearFeedback();
        setActiveView('droits-rgpd');
      }}
      onLogout={() => {
        setLastTab('accueil');
        setActiveView('accueil');
        logout();
      }}
    >
      {effectiveView === 'profil' && user ? (
        <ProfilePage
          user={user}
          token={token}
          demarches={demarches}
          favoris={favoris}
          onBack={() => setActiveView(lastTab === 'profil' ? 'accueil' : lastTab)}
          onOpenWorkspace={() => setActiveView('espace-chauffeur')}
          onOpenMobilite={() => selectTab('mobilite')}
          onOpenModeration={() => setActiveView('moderation')}
          onOpenPrivacy={() => setActiveView('droits-rgpd')}
          canInstallApp={pwaInstall.canPromptNative}
          onInstallApp={pwaInstall.promptInstall}
          onLogout={() => {
            setLastTab('accueil');
            setActiveView('accueil');
            logout();
          }}
        />
      ) : effectiveView === 'moderation' && user && token ? (
        <ModerationPage
          token={token}
          currentUser={user}
          offers={offers}
          onUpdateOffer={async (id, dto) => {
            await editOffer(id, dto, token);
          }}
          onDeleteOffer={async (id) => {
            await removeOffer(id, token);
          }}
          onRefreshMobilityCatalog={mobiliteCatalog.refresh}
          onBack={() => setActiveView('profil')}
        />
      ) : effectiveView === 'droits-rgpd' ? (
        <PrivacyPage
          user={user}
          token={token}
          consent={privacyConsent.consent}
          onSavePreferences={privacyConsent.savePreferences}
          onClearLocation={userLocation.clearLocation}
          onBack={() => setActiveView(lastTab)}
          onOpenAuth={openAuth}
          onUserUpdated={updateUserProfileState}
          onAccountDeleted={() => {
            userLocation.clearLocation();
            logout();
            setLastTab('accueil');
            setActiveView('accueil');
          }}
        />
      ) : effectiveView === 'espace-chauffeur' && user && token ? (
        <ChauffeurWorkspacePage
          user={user}
          token={token}
          onBackToProfile={() => setActiveView('profil')}
        />
      ) : effectiveView === 'offers' ? (
        <EmploiPage
          offers={offers}
          loading={offersLoading}
          error={offersError}
          currentUser={user}
          userLocation={userLocation.position}
          locatingUser={userLocation.status === 'locating'}
          onLocateUser={() => void userLocation.locate()}
          isFavorite={(id) => isFavorite('emploi', id)}
          onToggleFavorite={(id) => toggleFavorite('emploi', id)}
          onBack={() => selectTab('services')}
          onApplyOffer={async (offer) => {
            await submitDemarche(
              'candidature_emploi',
              `${offer.intitule_poste} — ${offer.nom_entreprise}`,
              offer.id_offre,
            );
          }}
          onCreateOffer={async (dto) => {
            if (!token) return;
            await addOffer(dto, token);
          }}
          onUpdateOffer={async (id, dto) => {
            if (!token) return;
            await editOffer(id, dto, token);
          }}
          onDeleteOffer={async (id) => {
            if (!token) return;
            await removeOffer(id, token);
          }}
        />
      ) : effectiveView === 'services' ? (
        <ServicesPage
          activeService={activeService}
          onSelectService={setActiveService}
          onNavigateTab={selectTab}
          userLocation={userLocation.position}
          points={mobiliteCatalog.points}
          onLocateUser={() => void userLocation.locate()}
          onOpenProfileOrAuth={() => {
            if (user) {
              setActiveView('profil');
            } else {
              openAuth();
            }
          }}
          onSubmitDemarche={async (type, labelLocal, referenceId) => {
            await submitDemarche(type, labelLocal, referenceId);
          }}
        />
      ) : effectiveView === 'agenda' ? (
        <AgendaPage
          user={user}
          token={token}
          onLoginRequest={openAuth}
          userLocation={userLocation.position}
          locatingUser={userLocation.status === 'locating'}
          onLocateUser={() => void userLocation.locate()}
        />
      ) : effectiveView === 'mobilite' ? (
        <MobilitePage
          user={user}
          token={token}
          onLoginRequest={openAuth}
          onBack={() => selectTab('services')}
          userLocationState={userLocation}
          catalogState={mobiliteCatalog}
        />
      ) : (
        <MobilitePage
          user={user}
          token={token}
          onLoginRequest={openAuth}
          isHome
          userLocationState={userLocation}
          catalogState={mobiliteCatalog}
        />
      )}

      <CookieConsentBanner
        consent={privacyConsent.consent}
        onAcceptAll={privacyConsent.acceptAll}
        onRejectOptional={privacyConsent.rejectOptional}
        onSavePreferences={privacyConsent.savePreferences}
        onOpenPrivacyPage={() => {
          clearFeedback();
          setActiveView('droits-rgpd');
        }}
      />

      <PwaInstallPrompt
        canPromptNative={pwaInstall.canPromptNative}
        canShowIosGuide={pwaInstall.canShowIosGuide}
        dismissed={pwaInstall.dismissed}
        onPromptInstall={pwaInstall.promptInstall}
        onDismiss={pwaInstall.dismiss}
      />
    </AppShell>
  );
}

export default App;
