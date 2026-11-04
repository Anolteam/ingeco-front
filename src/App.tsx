import { useState } from 'react';
import { useProjects } from './hooks/useProjects';
import { useLocations } from './hooks/useLocations';
import { ProjectForm } from './components/projects/ProjectForm';
import { ProjectList } from './components/projects/ProjectList';
import { DarkMap } from './components/map/DarkMap';

export type AppTab = 'projects' | 'map';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('projects');
  const { projects, loading: projectsLoading, error: projectsError, addProject, removeProject } = useProjects();
  const {
    locations,
    loading: locationsLoading,
    error: locationsError,
    selectedLocation,
    setSelectedLocation,
    selectedCategory,
    setSelectedCategory,
    reload: reloadLocations,
  } = useLocations();

  const activeError = activeTab === 'projects' ? projectsError : locationsError;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Sleek top navigation / app bar */}
      <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md px-4 sm:px-8 py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Ingeco Workspace
            </h1>
            <p className="text-xs text-zinc-400">
              Stack FastAPI (Clean Architecture) + React Vite
            </p>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-zinc-900/90 border border-zinc-800/80 p-1 rounded-xl shadow-inner ml-2 sm:ml-4" role="tablist">
            <button
              role="tab"
              aria-selected={activeTab === 'projects'}
              onClick={() => setActiveTab('projects')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
                activeTab === 'projects'
                  ? 'bg-zinc-800 text-white shadow-sm ring-1 ring-white/10'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
              }`}
            >
              Projets
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'map'}
              onClick={() => setActiveTab('map')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'map'
                  ? 'bg-zinc-800 text-white shadow-sm ring-1 ring-white/10'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
              }`}
            >
              Carte Territoire (93)
            </button>
          </nav>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-2">
          {activeTab === 'map' ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              OpenStreetMap Active
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-teal-500/10 text-teal-400 border border-teal-500/20">
              API REST Connectée
            </span>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* Error notification banner */}
        {activeError && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between">
            <div>
              <strong className="font-semibold text-rose-200">Erreur API:</strong> {activeError}
            </div>
          </div>
        )}

        {/* View Switching */}
        {activeTab === 'projects' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-1">
              <ProjectForm onSubmit={async (data) => { await addProject(data); }} />
            </div>
            <div className="md:col-span-2 space-y-4">
              <h3 className="text-lg font-semibold text-zinc-100">Projets enregistrés</h3>
              <ProjectList
                projects={projects}
                loading={projectsLoading}
                onDelete={async (id) => { await removeProject(id); }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white">
                  Cartographie Interactive du Territoire
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Guichet numérique & hubs territoriaux de Seine-Saint-Denis
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => reloadLocations()}
                  className="px-3 py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white rounded-lg border border-zinc-800 hover:border-zinc-700 shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Actualiser
                </button>
              </div>
            </div>

            <div className="h-[calc(100vh-210px)] min-h-[580px]">
              <DarkMap
                locations={locations}
                loading={locationsLoading}
                selectedLocation={selectedLocation}
                onSelectLocation={setSelectedLocation}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
