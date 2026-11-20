import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { formationService } from '../../services/formationService';
import { ApiClientError } from '../../services/apiClient';
import { formationErrorMessage } from '../../services/formationErrors';
import { PreinscriptionAdministration } from './PreinscriptionAdministration';
import type { UserRead } from '../../types/auth';
import {
  FORMATION_CATEGORIES, type CategorieFormation, type Formation, type FormationFilters,
  type FormationInput, type PreinscriptionInput,
} from '../../types/formation';
import {
  buttonClass, fieldClass, secondaryClass, FORMATION_FIELDS, FormationEditor, PreinscriptionForm,
} from './FormationForms';

export function FormationWorkspace({ user, token, onLogin }: {
  user: UserRead | null; token: string | null; onLogin: () => void;
}) {
  const [formations, setFormations] = useState<Formation[]>([]);
  const [filters, setFilters] = useState<FormationFilters>({});
  const [search, setSearch] = useState('');
  const [categorie, setCategorie] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selected, setSelected] = useState<Formation | null>(null);
  const [editor, setEditor] = useState<Formation | 'new' | null>(null);
  const [loginRequired, setLoginRequired] = useState(false);
  const requestVersion = useRef(0);
  const currentToken = useRef(token);
  currentToken.current = token;
  const isAdmin = user?.type_profil === 'admin' && Boolean(token);

  const loadCatalogue = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError(null);
    try {
      const data = await formationService.getAll(filters);
      if (version === requestVersion.current) setFormations(data);
    } catch (err) {
      if (version === requestVersion.current) setError(formationErrorMessage(err));
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadCatalogue();
    return () => { requestVersion.current++; };
  }, [loadCatalogue]);

  // Never retain administration data after logout or an account change.
  useEffect(() => {
    setEditor(null);
    setError(null);
    setSuccess(null);
    setLoginRequired(false);
  }, [token]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await action();
    } catch (err) {
      setError(formationErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const saveFormation = (data: FormationInput) => run(async () => {
    if (!isAdmin || !token) return;
    if (editor && editor !== 'new') {
      const changes = Object.fromEntries(Object.entries(data).filter(([key, value]) =>
        value !== editor[key as keyof FormationInput])) as Partial<FormationInput>;
      if (Object.keys(changes).length === 0) {
        setSuccess('Aucune modification à enregistrer.');
        return;
      }
      const updated = await formationService.update(editor.id_formation, changes, token);
      if (selected?.id_formation === updated.id_formation) setSelected(updated);
      setSuccess('Formation modifiée.');
    } else {
      await formationService.create(data, token);
      setSuccess('Formation créée.');
    }
    setEditor(null);
    await loadCatalogue();
  });

  const submitPreinscription = (data: PreinscriptionInput) => run(async () => {
    if (!selected || !user || !token) return;
    setLoginRequired(false);
    try {
      await formationService.preinscrire(selected.id_formation, data, token);
      if (currentToken.current === token) {
        setSuccess('Votre demande de préinscription a bien été envoyée. Elle ne confirme pas votre admission.');
      }
    } catch (err) {
      if (currentToken.current !== token) return;
      if (err instanceof ApiClientError && err.status === 409) {
        setError('Vous avez déjà envoyé une demande pour cette formation.');
      } else {
        setError(formationErrorMessage(err));
        setLoginRequired(err instanceof ApiClientError && err.status === 401);
      }
    }
  });

  const applyFilters = (event: FormEvent) => {
    event.preventDefault();
    setFilters({ search, categorie: categorie ? categorie as CategorieFormation : undefined });
    setSelected(null);
  };

  return (
    <section aria-labelledby="formations-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="formations-heading" className="text-2xl font-bold text-slate-900">Formation — Potentiel Réussite</h2>
          <p className="mt-2 text-slate-600">Découvrez les formations, modules de compétences clés et ateliers de remise à niveau.</p>
        </div>
        {isAdmin && <button type="button" disabled={busy} className={buttonClass} onClick={() => {
          setEditor('new'); setError(null); setSuccess(null);
        }}>Ajouter une formation</button>}
      </div>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-800">{error}</div>}
      {loginRequired && <button type="button" className={buttonClass} onClick={onLogin}>Se reconnecter</button>}
      {success && <div role="status" className="rounded-lg border border-teal-200 bg-teal-50 p-4 text-teal-800">{success}</div>}

      {isAdmin && editor && <FormationEditor key={editor === 'new' ? 'new' : editor.id_formation}
        initial={editor === 'new' ? undefined : editor} busy={busy} onSubmit={saveFormation} onCancel={() => setEditor(null)} />}

      <form onSubmit={applyFilters} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-0 sm:basis-64 sm:flex-1">
          <label htmlFor="formation-search" className="mb-1 block text-sm font-medium">Rechercher une formation</label>
          <input id="formation-search" className={fieldClass} maxLength={150} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div>
          <label htmlFor="formation-filter" className="mb-1 block text-sm font-medium">Catégorie</label>
          <select id="formation-filter" className={fieldClass} value={categorie} onChange={(e) => setCategorie(e.target.value)}>
            <option value="">Toutes les catégories</option>
            {Object.entries(FORMATION_CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <button type="submit" className={buttonClass} disabled={busy}>Rechercher</button>
        <button type="button" className={secondaryClass} disabled={busy} onClick={() => {
          setSearch(''); setCategorie(''); setFilters({}); setSelected(null);
        }}>Réinitialiser</button>
      </form>

      {loading ? <p role="status">Chargement des formations…</p> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {formations.map((formation) => (
            <article key={formation.id_formation} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
              <span className="text-sm font-medium text-teal-700">{FORMATION_CATEGORIES[formation.categorie]}</span>
              <h3 className="text-lg font-semibold">{formation.titre}</h3>
              <p className="line-clamp-3 text-slate-600">{formation.description}</p>
              <p className="text-sm text-slate-600">Durée : {formation.duree}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} className={secondaryClass} aria-label={`Voir ${formation.titre}`}
                  onClick={() => void run(async () => {
                    const detail = await formationService.getById(formation.id_formation);
                    setSelected(detail);
                  })}>Voir la formation</button>
                {isAdmin && <>
                  <button type="button" className={secondaryClass} disabled={busy} aria-label={`Modifier ${formation.titre}`}
                    onClick={() => { setEditor(formation); setError(null); setSuccess(null); }}>Modifier</button>
                  <button type="button" className={secondaryClass} disabled={busy} aria-label={`Supprimer ${formation.titre}`}
                    onClick={() => void run(async () => {
                      await formationService.delete(formation.id_formation, token!);
                      if (selected?.id_formation === formation.id_formation) setSelected(null);
                      setSuccess('Formation supprimée.');
                      await loadCatalogue();
                    })}>Supprimer</button>
                </>}
              </div>
            </article>
          ))}
          {formations.length === 0 && <p className="py-6 text-slate-600">Aucune formation trouvée.</p>}
        </div>
      )}

      {selected && <section aria-label="Détail de la formation" className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-bold">{selected.titre}</h3>
          <button type="button" className={secondaryClass} disabled={busy} onClick={() => setSelected(null)}>Fermer la fiche</button>
        </div>
        <p className="text-sm font-medium text-teal-700">{FORMATION_CATEGORIES[selected.categorie]}</p>
        <dl className="space-y-3">
          {FORMATION_FIELDS.filter(({ key }) => key !== 'titre').map(({ key, label }) => (
            <div key={key}><dt className="font-semibold">{label}</dt><dd className="whitespace-pre-wrap text-slate-600">{selected[key]}</dd></div>
          ))}
        </dl>
        {user && token ? (
          <PreinscriptionForm key={`${selected.id_formation}-${user.id_utilisateur}`} user={user} busy={busy} onSubmit={submitPreinscription} />
        ) : (
          <div className="space-y-3 border-t border-slate-200 pt-5">
            <p>Connectez-vous pour envoyer une demande de préinscription à cette formation.</p>
            <button type="button" className={buttonClass} onClick={onLogin}>Se connecter pour se préinscrire</button>
          </div>
        )}
      </section>}

      {isAdmin && <PreinscriptionAdministration key={token} token={token!} onLogin={onLogin} />}
    </section>
  );
}
