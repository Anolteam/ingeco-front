import { useState } from 'react';
import { AgendaPage } from './components/agenda/AgendaPage';
import { AuthSwitch } from './components/ui/auth-switch';
import { JobListing } from './components/ui/job-listing';
import { useAuth } from './hooks/useAuth';
import { useOffers } from './hooks/useOffers';

type SpaceView = 'offers' | 'agenda';
type ActiveView = SpaceView | 'auth';

const SPACE_TABS: ReadonlyArray<{ id: SpaceView; label: string; subtitle: string }> = [
  { id: 'offers', label: 'Emploi', subtitle: 'Emploi & Opportunités' },
  { id: 'agenda', label: 'Agenda et actualités', subtitle: 'Agenda & Actualités' },
];

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('offers');
  const [lastSpace, setLastSpace] = useState<SpaceView>('offers');
  const { offers, loading, error, addOffer, editOffer, removeOffer } = useOffers();
  const {
    user,
    token,
    loading: authLoading,
    error: authError,
    successMessage: authSuccess,
    login,
    register,
    logout,
    clearFeedback,
  } = useAuth();

  const openAuthView = () => {
    clearFeedback();
    setActiveView('auth');
  };

  const openSpace = (space: SpaceView) => {
    clearFeedback();
    setLastSpace(space);
    setActiveView(space);
  };

  const returnToSpace = () => {
    clearFeedback();
    setActiveView(lastSpace);
  };

  if (activeView === 'auth') {
    return (
      <div className="min-h-screen flex flex-col">
        <nav
          aria-label="Navigation authentification"
          className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between"
        >
          <span className="font-bold text-slate-900 tracking-tight">INGECO CONNECT</span>
          <button
            type="button"
            onClick={returnToSpace}
            className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
          >
            {lastSpace === 'agenda' ? "Retour à l'agenda" : "Retour aux offres d'emploi"}
          </button>
        </nav>

        <div className="flex-1">
          <AuthSwitch
            loading={authLoading}
            error={authError}
            successMessage={authSuccess}
            onLogin={async (credentials) => {
              await login(credentials);
              setActiveView(lastSpace);
            }}
            onRegister={async (data) => {
              await register(data);
            }}
            onModeChange={() => {
              clearFeedback();
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              INGECO CONNECT
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {SPACE_TABS.find((tab) => tab.id === activeView)?.subtitle} — Territoire de
              Seine-Saint-Denis (93)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-brand-50 text-brand-700 border border-teal-200">
              API REST Connectée
            </span>
            {user ? (
              <>
                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {user.prenom} {user.nom} ({user.type_profil})
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition"
                >
                  Déconnexion
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={openAuthView}
                className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition shadow-sm"
              >
                Connexion / Inscription
              </button>
            )}
          </div>
        </header>

        <nav aria-label="Espaces INGECO CONNECT" className="-mt-4">
          <ul className="flex flex-wrap gap-2">
            {SPACE_TABS.map((tab) => (
              <li key={tab.id}>
                <button
                  type="button"
                  onClick={() => openSpace(tab.id)}
                  aria-current={activeView === tab.id ? 'page' : undefined}
                  className={[
                    'inline-flex items-center rounded-full border px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2',
                    activeView === tab.id
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {activeView === 'agenda' ? (
          <main>
            <AgendaPage user={user} token={token} onLoginRequest={openAuthView} />
          </main>
        ) : (
          <main className="space-y-8">
            {error && (
              <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                <strong>Erreur API:</strong> {error}
              </div>
            )}

            <JobListing
              offers={offers}
              loading={loading}
              currentUser={user}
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
          </main>
        )}
      </div>
    </div>
  );
}

export default App;
