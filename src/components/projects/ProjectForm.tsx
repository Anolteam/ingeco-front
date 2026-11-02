import React, { useState } from 'react';
import type { CreateProjectDTO } from '../../types/project';

interface ProjectFormProps {
  onSubmit: (data: CreateProjectDTO) => Promise<void>;
}

export const ProjectForm: React.FC<ProjectFormProps> = ({ onSubmit }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'pending' | 'completed'>('active');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      setIsSubmitting(true);
      await onSubmit({ title, description, status });
      setTitle('');
      setDescription('');
      setStatus('active');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
      <h3 className="text-lg font-semibold text-slate-800">Ajouter un nouveau projet</h3>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Titre</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex: Refonte Dashboard"
          required
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Détails du projet..."
          rows={3}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Statut</label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as 'active' | 'pending' | 'completed')}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
        >
          <option value="active">Actif</option>
          <option value="pending">En attente</option>
          <option value="completed">Terminé</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={isSubmitting || !title.trim()}
        className="w-full py-2 px-4 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-lg shadow transition duration-150 disabled:opacity-50 text-sm"
      >
        {isSubmitting ? 'Création...' : 'Créer le projet'}
      </button>
    </form>
  );
};
