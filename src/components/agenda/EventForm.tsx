import { useState, type FormEvent } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SelectField,
  TextField,
  TextareaField,
} from '../ui';
import type {
  CreateEvenementDTO,
  FormatEvenement,
  PublicCible,
  TypeEvenement,
} from '../../types/agenda';
import {
  FORMAT_LABELS,
  PUBLIC_LABELS,
  TYPE_EVENEMENT_META,
  TYPE_EVENEMENT_OPTIONS,
} from './labels';

export interface EventFormProps {
  onSubmit: (dto: CreateEvenementDTO) => Promise<void>;
  onCancel: () => void;
}

export function EventForm({ onSubmit, onCancel }: EventFormProps) {
  const [titre, setTitre] = useState('');
  const [typeEvenement, setTypeEvenement] = useState<TypeEvenement>('emploi');
  const [formatEvenement, setFormatEvenement] = useState<FormatEvenement>('atelier');
  const [publicCible, setPublicCible] = useState<PublicCible>('tous');
  const [date, setDate] = useState('');
  const [heureDebut, setHeureDebut] = useState('10:00');
  const [heureFin, setHeureFin] = useState('12:00');
  const [lieu, setLieu] = useState('');
  const [places, setPlaces] = useState('20');
  const [intervenants, setIntervenants] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        titre: titre.trim(),
        type_evenement: typeEvenement,
        format_evenement: formatEvenement,
        public_cible: publicCible,
        date_debut: `${date}T${heureDebut}:00`,
        date_fin: heureFin ? `${date}T${heureFin}:00` : null,
        lieu: lieu.trim(),
        nb_places_max: Math.max(1, Number(places) || 1),
        intervenants: intervenants
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        description: description.trim() || null,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card surface="100" padding="lg">
      <CardHeader>
        <CardTitle>Publier un nouvel événement</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <TextField
                id="evt-titre"
                label="Titre de l'événement"
                required
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
              />
            </div>

            <SelectField
              id="evt-theme"
              label="Thème"
              value={typeEvenement}
              onChange={(e) => setTypeEvenement(e.target.value as TypeEvenement)}
              options={TYPE_EVENEMENT_OPTIONS.map((opt) => ({
                value: opt,
                label: TYPE_EVENEMENT_META[opt].label,
              }))}
            />

            <SelectField
              id="evt-format"
              label="Format"
              value={formatEvenement}
              onChange={(e) => setFormatEvenement(e.target.value as FormatEvenement)}
              options={(Object.keys(FORMAT_LABELS) as FormatEvenement[]).map((opt) => ({
                value: opt,
                label: FORMAT_LABELS[opt],
              }))}
            />

            <TextField
              id="evt-date"
              type="date"
              label="Date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-2">
              <TextField
                id="evt-debut"
                type="time"
                label="Début"
                required
                value={heureDebut}
                onChange={(e) => setHeureDebut(e.target.value)}
              />
              <TextField
                id="evt-fin"
                type="time"
                label="Fin"
                value={heureFin}
                onChange={(e) => setHeureFin(e.target.value)}
              />
            </div>

            <TextField
              id="evt-lieu"
              label="Lieu (adresse)"
              required
              value={lieu}
              onChange={(e) => setLieu(e.target.value)}
            />

            <TextField
              id="evt-places"
              type="number"
              min={1}
              label="Places"
              required
              value={places}
              onChange={(e) => setPlaces(e.target.value)}
            />

            <SelectField
              id="evt-public"
              label="Public concerné"
              value={publicCible}
              onChange={(e) => setPublicCible(e.target.value as PublicCible)}
              options={(Object.keys(PUBLIC_LABELS) as PublicCible[]).map((opt) => ({
                value: opt,
                label: PUBLIC_LABELS[opt],
              }))}
            />

            <TextField
              id="evt-intervenants"
              label="Intervenant·e·s (séparé·e·s par une virgule)"
              value={intervenants}
              onChange={(e) => setIntervenants(e.target.value)}
            />
          </div>

          <TextareaField
            id="evt-desc"
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="cta" loading={submitting}>
              Publier l&apos;événement
            </Button>
            <Button type="button" variant="secondary" onClick={onCancel}>
              Annuler
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
