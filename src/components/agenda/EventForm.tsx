import { useState, type FormEvent } from 'react';
import type {
  CreateEvenementDTO,
  FormatEvenement,
  PublicCible,
  TypeEvenement,
} from '../../types/agenda';
import {
  FORMAT_LABELS,
  INPUT_CLASS,
  PRIMARY_BUTTON_CLASS,
  PUBLIC_LABELS,
  SECONDARY_BUTTON_CLASS,
  TYPE_EVENEMENT_META,
  TYPE_EVENEMENT_OPTIONS,
} from './labels';

export interface EventFormProps {
  onSubmit: (dto: CreateEvenementDTO) => Promise<void>;
  onCancel: () => void;
}

interface FormValues {
  titre: string;
  type_evenement: TypeEvenement;
  format_evenement: FormatEvenement;
  date: string;
  heure_debut: string;
  heure_fin: string;
  lieu: string;
  informations_acces: string;
  intervenants: string;
  nb_places_max: string;
  public_cible: PublicCible;
  description: string;
}

const INITIAL_VALUES: FormValues = {
  titre: '',
  type_evenement: 'emploi',
  format_evenement: 'atelier',
  date: '',
  heure_debut: '14:00',
  heure_fin: '',
  lieu: '',
  informations_acces: '',
  intervenants: '',
  nb_places_max: '20',
  public_cible: 'tous',
  description: '',
};

function toCreateEvenementDTO(values: FormValues): CreateEvenementDTO {
  return {
    titre: values.titre.trim(),
    type_evenement: values.type_evenement,
    format_evenement: values.format_evenement,
    date_debut: `${values.date}T${values.heure_debut}:00`,
    date_fin: values.heure_fin ? `${values.date}T${values.heure_fin}:00` : null,
    lieu: values.lieu.trim(),
    informations_acces: values.informations_acces.trim() || null,
    intervenants: values.intervenants
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    nb_places_max: Number(values.nb_places_max),
    public_cible: values.public_cible,
    description: values.description.trim() || null,
  };
}

export function EventForm({ onSubmit, onCancel }: EventFormProps) {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (values.heure_fin && values.heure_fin < values.heure_debut) {
      setFormError("L'heure de fin doit être après l'heure de début.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await onSubmit(toCreateEvenementDTO(values));
      setValues(INITIAL_VALUES);
    } catch {
      // The error banner is handled by the agenda hook.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      data-slot="agenda-event-form"
      aria-label="Publier un événement"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 sm:p-5"
    >
      <div className="sm:col-span-2">
        <label htmlFor="evt-titre" className="mb-1 block text-sm font-medium text-slate-800">
          Titre de l&apos;événement
        </label>
        <input
          id="evt-titre"
          required
          maxLength={150}
          value={values.titre}
          onChange={(e) => update('titre', e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor="evt-type" className="mb-1 block text-sm font-medium text-slate-800">
          Thème
        </label>
        <select
          id="evt-type"
          value={values.type_evenement}
          onChange={(e) => update('type_evenement', e.target.value as TypeEvenement)}
          className={INPUT_CLASS}
        >
          {TYPE_EVENEMENT_OPTIONS.map((type) => (
            <option key={type} value={type}>
              {TYPE_EVENEMENT_META[type].label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="evt-format" className="mb-1 block text-sm font-medium text-slate-800">
          Format
        </label>
        <select
          id="evt-format"
          value={values.format_evenement}
          onChange={(e) => update('format_evenement', e.target.value as FormatEvenement)}
          className={INPUT_CLASS}
        >
          {(Object.keys(FORMAT_LABELS) as FormatEvenement[]).map((format) => (
            <option key={format} value={format}>
              {FORMAT_LABELS[format]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="evt-date" className="mb-1 block text-sm font-medium text-slate-800">
          Date
        </label>
        <input
          id="evt-date"
          type="date"
          required
          value={values.date}
          onChange={(e) => update('date', e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="evt-debut" className="mb-1 block text-sm font-medium text-slate-800">
            Début
          </label>
          <input
            id="evt-debut"
            type="time"
            required
            value={values.heure_debut}
            onChange={(e) => update('heure_debut', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="evt-fin" className="mb-1 block text-sm font-medium text-slate-800">
            Fin
          </label>
          <input
            id="evt-fin"
            type="time"
            value={values.heure_fin}
            onChange={(e) => update('heure_fin', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="evt-lieu" className="mb-1 block text-sm font-medium text-slate-800">
          Lieu (adresse)
        </label>
        <input
          id="evt-lieu"
          required
          maxLength={255}
          value={values.lieu}
          onChange={(e) => update('lieu', e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="evt-acces" className="mb-1 block text-sm font-medium text-slate-800">
          Comment venir (transports, accessibilité)
        </label>
        <input
          id="evt-acces"
          maxLength={500}
          value={values.informations_acces}
          onChange={(e) => update('informations_acces', e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor="evt-intervenants" className="mb-1 block text-sm font-medium text-slate-800">
          Intervenants (séparés par des virgules)
        </label>
        <input
          id="evt-intervenants"
          value={values.intervenants}
          onChange={(e) => update('intervenants', e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="evt-places" className="mb-1 block text-sm font-medium text-slate-800">
            Places
          </label>
          <input
            id="evt-places"
            type="number"
            min={1}
            required
            value={values.nb_places_max}
            onChange={(e) => update('nb_places_max', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="evt-public" className="mb-1 block text-sm font-medium text-slate-800">
            Public
          </label>
          <select
            id="evt-public"
            value={values.public_cible}
            onChange={(e) => update('public_cible', e.target.value as PublicCible)}
            className={INPUT_CLASS}
          >
            {(Object.keys(PUBLIC_LABELS) as PublicCible[]).map((item) => (
              <option key={item} value={item}>
                {PUBLIC_LABELS[item]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="evt-description" className="mb-1 block text-sm font-medium text-slate-800">
          Description courte
        </label>
        <textarea
          id="evt-description"
          rows={3}
          maxLength={5000}
          value={values.description}
          onChange={(e) => update('description', e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      {formError && (
        <p role="alert" className="text-sm font-medium text-rose-800 sm:col-span-2">
          {formError}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className={SECONDARY_BUTTON_CLASS}>
          Annuler
        </button>
        <button type="submit" disabled={submitting} className={PRIMARY_BUTTON_CLASS}>
          {submitting ? 'Publication…' : "Publier l'événement"}
        </button>
      </div>
    </form>
  );
}
