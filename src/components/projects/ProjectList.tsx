import React from 'react';
import type { Project } from '../../types/project';

interface ProjectListProps {
  projects: Project[];
  loading: boolean;
  onDelete: (id: string) => Promise<void>;
}

export const ProjectList: React.FC<ProjectListProps> = ({ projects, loading, onDelete }) => {
  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
        <p className="text-slate-500 text-sm">Aucun projet trouvé. Créez-en un pour commencer !</p>
      </div>
    );
  }

  const getStatusBadge = (status: Project['status']) => {
    switch (status) {
      case 'active':
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Actif</span>;
      case 'pending':
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">En attente</span>;
      case 'completed':
        return <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-800">Terminé</span>;
    }
  };

  return (
    <div className="grid gap-4">
      {projects.map((project) => (
        <div
          key={project.id}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition duration-150 flex justify-between items-start"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-slate-900">{project.title}</h4>
              {getStatusBadge(project.status)}
            </div>
            {project.description && (
              <p className="text-sm text-slate-600">{project.description}</p>
            )}
            <p className="text-xs text-slate-400">
              Créé le : {new Date(project.created_at).toLocaleDateString('fr-FR')}
            </p>
          </div>
          <button
            onClick={() => onDelete(project.id)}
            className="text-xs text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2.5 py-1.5 rounded transition"
          >
            Supprimer
          </button>
        </div>
      ))}
    </div>
  );
};
