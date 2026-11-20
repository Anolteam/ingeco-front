import { useRef, useState, type FormEvent } from 'react';
import type { UserRead } from '../../types/auth';
import {
  FORMATION_CATEGORIES,
  type CategorieFormation, type FormationInput, type PreinscriptionInput,
} from '../../types/formation';

export const fieldClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-teal-500';
export const buttonClass = 'rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
export const secondaryClass = 'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50';

export const FORMATION_FIELDS = [
  { key: 'titre', label: 'Titre', max: 150 },
  { key: 'description', label: 'Description', max: 5000 },
  { key: 'objectifs', label: 'Objectifs', max: 3000 },
  { key: 'prerequis', label: 'Prérequis', max: 2000 },
  { key: 'duree', label: 'Durée', max: 100 },
  { key: 'prise_en_charge_financiere', label: 'Prise en charge financière', max: 2000 },
] as const;

const emptyFormation: FormationInput = {
  titre: '', description: '', objectifs: '', prerequis: '', duree: '',
  prise_en_charge_financiere: '', categorie: 'formation',
};

export function FormationEditor({ initial, busy, onSubmit, onCancel }: {
  initial?: FormationInput;
  busy: boolean;
  onSubmit: (data: FormationInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<FormationInput>(initial ?? emptyFormation);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSubmit(values);
  };
  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-teal-200 bg-white p-6">
      <h3 className="text-xl font-semibold">{initial ? 'Modifier la formation' : 'Nouvelle formation'}</h3>
      <fieldset disabled={busy} className="space-y-4">
        {FORMATION_FIELDS.map(({ key, label, max }) => (
          <div key={key}>
            <label htmlFor={`formation-${key}`} className="mb-1 block text-sm font-medium">{label}</label>
            {key === 'titre' || key === 'duree' ? (
              <input id={`formation-${key}`} className={fieldClass} required maxLength={max}
                value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />
            ) : (
              <textarea id={`formation-${key}`} className={fieldClass} required maxLength={max} rows={3}
                value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />
            )}
          </div>
        ))}
        <label className="block text-sm font-medium" htmlFor="formation-categorie">Catégorie de la formation</label>
        <select id="formation-categorie" className={fieldClass} value={values.categorie}
          onChange={(e) => setValues({ ...values, categorie: e.target.value as CategorieFormation })}>
          {Object.entries(FORMATION_CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <div className="flex flex-wrap gap-2">
          <button className={buttonClass} type="submit">{busy ? 'Enregistrement…' : initial ? 'Enregistrer les modifications' : 'Créer la formation'}</button>
          <button className={secondaryClass} type="button" onClick={onCancel}>Annuler</button>
        </div>
      </fieldset>
    </form>
  );
}

export function PreinscriptionForm({ busy, user, onSubmit }: {
  busy: boolean;
  user: UserRead;
  onSubmit: (data: PreinscriptionInput) => Promise<void>;
}) {
  const [values, setValues] = useState({
    nom: user.nom, prenom: user.prenom, email: user.email,
    telephone: user.telephone ?? '', message: '',
  });
  const submitting = useRef(false);
  return (
    <form className="space-y-4 border-t border-slate-200 pt-5" onSubmit={async (e) => {
      e.preventDefault();
      if (busy || submitting.current) return;
      submitting.current = true;
      try {
        await onSubmit(values);
      } finally {
        submitting.current = false;
      }
    }}>
      <h4 className="text-lg font-semibold">Se préinscrire</h4>
      <p className="text-sm text-slate-600">La préinscription exprime votre intérêt et ne confirme pas votre admission.</p>
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        {([
          ['nom', 'Nom', 50], ['prenom', 'Prénom', 50], ['email', 'Email', 100],
          ['telephone', 'Téléphone (facultatif)', 20],
        ] as const).map(([key, label, max]) => (
          <div key={key}>
            <label htmlFor={`preinscription-${key}`} className="mb-1 block text-sm font-medium">{label}</label>
            <input id={`preinscription-${key}`} className={fieldClass} maxLength={max}
              type={key === 'email' ? 'email' : key === 'telephone' ? 'tel' : 'text'}
              required={key !== 'telephone'} value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })} />
          </div>
        ))}
        <div className="sm:col-span-2">
          <label htmlFor="preinscription-message" className="mb-1 block text-sm font-medium">Message (facultatif)</label>
          <textarea id="preinscription-message" className={fieldClass} rows={3} maxLength={2000}
            value={values.message} onChange={(e) => setValues({ ...values, message: e.target.value })} />
        </div>
        <button className={`${buttonClass} sm:col-span-2`} type="submit" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer ma préinscription'}</button>
      </fieldset>
    </form>
  );
}
