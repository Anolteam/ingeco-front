import { useProjects } from './hooks/useProjects';
import { ProjectForm } from './components/projects/ProjectForm';
import { ProjectList } from './components/projects/ProjectList';

export function App() {
  const { projects, loading, error, addProject, removeProject } = useProjects();

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Ingeco Workspace</h1>
            <p className="text-sm text-slate-500 mt-1">
              Stack FastAPI (Clean Architecture) + React Vite
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200">
              API REST Connectée
            </span>
          </div>
        </header>

        {error && (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <strong>Erreur API:</strong> {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1">
            <ProjectForm onSubmit={async (data) => { await addProject(data); }} />
          </div>
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-lg font-semibold text-slate-800">Projets enregistrés</h3>
            <ProjectList
              projects={projects}
              loading={loading}
              onDelete={async (id) => { await removeProject(id); }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
