import { useEffect, useRef, useState } from 'react';
import { formationService } from '../../services/formationService';
import { formationErrorMessage } from '../../services/formationErrors';
import { ApiClientError } from '../../services/apiClient';
import {
  PREINSCRIPTION_STATUTS, type PreinscriptionAdmin, type PreinscriptionUpdate,
  type StatutPreinscription,
} from '../../types/formation';
import { buttonClass, fieldClass } from './FormationForms';

function PreinscriptionRequest({ item, formationTitle, busy, saving, onSave }: {
  item: PreinscriptionAdmin;
  formationTitle: string;
  busy: boolean;
  saving: boolean;
  onSave: (id: number, changes: PreinscriptionUpdate) => Promise<void>;
}) {
  const [statut, setStatut] = useState(item.statut);
  const [note, setNote] = useState(item.note_interne ?? '');
  useEffect(() => {
    setStatut(item.statut);
    setNote(item.note_interne ?? '');
  }, [item]);
  const changes: PreinscriptionUpdate = {};
  if (item.statut !== 'retiree' && statut !== 'retiree' && statut !== item.statut) changes.statut = statut;
  const normalizedNote = note.trim() || null;
  if (normalizedNote !== item.note_interne) changes.note_interne = normalizedNote;
  const id = item.id_preinscription;

  return (
    <article aria-label={`Demande #${id}`} className="space-y-4 py-5">
      <div className="space-y-1 break-words">
        <h4 className="font-semibold">{item.prenom} {item.nom}</h4>
        <p className="text-sm text-teal-800">{formationTitle} — Formation #{item.id_formation}</p>
        <p>{item.email}{item.telephone ? ` · ${item.telephone}` : ''}</p>
        <p className="whitespace-pre-wrap text-slate-600">{item.message || 'Aucun message.'}</p>
        <p className="text-sm text-slate-500">Reçue le {new Date(item.created_at).toLocaleString('fr-FR')}</p>
        <p className="text-sm font-medium">Statut : {PREINSCRIPTION_STATUTS[item.statut]}</p>
      </div>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (!busy && Object.keys(changes).length) void onSave(id, changes);
      }}>
        <fieldset disabled={busy} className="space-y-3">
          {item.statut === 'retiree' ? <p className="text-sm text-slate-600">Le statut d’une demande retirée ne peut pas être modifié.</p> : <div>
            <label className="mb-1 block text-sm font-medium" htmlFor={`request-status-${id}`}>Statut de la demande #{id}</label>
            <select id={`request-status-${id}`} className={fieldClass} value={statut}
              onChange={(e) => setStatut(e.target.value as StatutPreinscription)}>
              {Object.entries(PREINSCRIPTION_STATUTS).filter(([value]) => value !== 'retiree')
                .map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>}
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor={`request-note-${id}`}>Note interne de la demande #{id}</label>
            <textarea id={`request-note-${id}`} className={fieldClass} value={note} maxLength={2000} rows={3}
              onChange={(e) => setNote(e.target.value)} aria-describedby={`request-note-help-${id}`} />
            <p id={`request-note-help-${id}`} className="text-sm text-slate-500">Facultative et réservée aux administrateurs. {note.length}/2000 caractères. Vous pouvez enregistrer un changement de statut sans note. Videz le champ pour effacer la note.</p>
          </div>
          <button type="submit" className={buttonClass} disabled={busy || !Object.keys(changes).length}>
            {saving ? 'Enregistrement…' : 'Enregistrer la demande'}
          </button>
          {item.statut !== 'retiree' && item.statut !== 'refusee' && <button type="button" className="ml-2 rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            disabled={busy} onClick={() => void onSave(id, { statut: 'refusee' })}>Refuser la demande</button>}
        </fieldset>
      </form>
    </article>
  );
}

export function PreinscriptionAdministration({ token, onLogin }: { token: string; onLogin: () => void }) {
  const [formationId, setFormationId] = useState('');
  const [statut, setStatut] = useState<StatutPreinscription | ''>('');
  const [items, setItems] = useState<PreinscriptionAdmin[] | null>(null);
  const [titles, setTitles] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loginRequired, setLoginRequired] = useState(false);
  const inFlight = useRef(false);
  const active = useRef(true);
  const busy = loading || savingId !== null;
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  const reportError = (err: unknown) => {
    setError(formationErrorMessage(err));
    setLoginRequired(err instanceof ApiClientError && err.status === 401);
  };

  const load = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setItems(null);
    setError(null);
    setSuccess(null);
    setLoginRequired(false);
    try {
      const [data, catalogue] = await Promise.all([
        formationService.getPreinscriptions(token, {
          ...(formationId ? { formation_id: Number(formationId) } : {}),
          ...(statut ? { statut } : {}),
        }),
        formationService.getAll(),
      ]);
      if (active.current) {
        setItems(data);
        setTitles(Object.fromEntries(catalogue.map((item) => [item.id_formation, item.titre])));
      }
    } catch (err) {
      if (active.current) reportError(err);
    } finally {
      inFlight.current = false;
      if (active.current) setLoading(false);
    }
  };

  const save = async (id: number, changes: PreinscriptionUpdate) => {
    if (inFlight.current) return;
    if (changes.statut === 'refusee' && !window.confirm('Voulez-vous vraiment refuser cette demande de préinscription ?')) return;
    inFlight.current = true;
    setSavingId(id);
    setError(null);
    setSuccess(null);
    setLoginRequired(false);
    try {
      const updated = await formationService.updatePreinscription(id, changes, token);
      if (active.current) {
        setItems((previous) => previous!.map((item) => item.id_preinscription === id ? updated : item));
        setSuccess('La demande de préinscription a été mise à jour.');
      }
    } catch (err) {
      if (active.current) reportError(err);
    } finally {
      inFlight.current = false;
      if (active.current) setSavingId(null);
    }
  };

  return (
    <section aria-labelledby="preinscriptions-heading" className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <h3 id="preinscriptions-heading" className="text-xl font-semibold">Préinscriptions reçues</h3>
      <form onSubmit={(e) => { e.preventDefault(); void load(); }}>
        <fieldset disabled={busy} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="preinscriptions-filter" className="mb-1 block text-sm font-medium">Identifiant de formation (facultatif)</label>
            <input id="preinscriptions-filter" className={fieldClass} type="number" min={1} step={1}
              value={formationId} onChange={(e) => setFormationId(e.target.value)} />
          </div>
          <div>
            <label htmlFor="preinscriptions-status" className="mb-1 block text-sm font-medium">Statut des demandes</label>
            <select id="preinscriptions-status" className={fieldClass} value={statut}
              onChange={(e) => setStatut(e.target.value as StatutPreinscription | '')}>
              <option value="">Tous les statuts</option>
              {Object.entries(PREINSCRIPTION_STATUTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <button className={buttonClass} disabled={busy} type="submit">Charger les préinscriptions</button>
        </fieldset>
      </form>
      {loading && <p role="status">Chargement des préinscriptions…</p>}
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-800">{error}</div>}
      {loginRequired && <button type="button" className={buttonClass} onClick={onLogin}>Se reconnecter</button>}
      {success && <p role="status" className="rounded-lg border border-teal-200 bg-teal-50 p-4 text-teal-800">{success}</p>}
      {items !== null && <>
        <p role="status">{items.length} préinscription(s)</p>
        {items.length === 0 && <p className="text-slate-600">Aucune demande de préinscription pour ces filtres.</p>}
        <div className="divide-y divide-slate-200">
          {items.map((item) => <PreinscriptionRequest key={item.id_preinscription} item={item}
            formationTitle={titles[item.id_formation] ?? `Formation #${item.id_formation}`}
            busy={busy} saving={savingId === item.id_preinscription} onSave={save} />)}
        </div>
      </>}
    </section>
  );
}
