import { useState, type FormEvent } from 'react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SelectField,
  TextField,
} from '../ui';
import type { ServiceViewProps } from './FormationView';

const EQUIPMENT_LIST = [
  {
    name: 'Postes informatiques équipés',
    detail: 'Ordinateurs connectés avec suite bureautique, création de CV et accès wifi haut débit.',
    badge: 'Accès libre ou réservé',
  },
  {
    name: 'Imprimante, scanner & numérisation',
    detail: 'Impression de dossiers administratifs, CV et pièces justificatives sur place.',
    badge: 'Gratuit jusqu’à 10 pages',
  },
  {
    name: 'Atelier IA utile & productivité',
    detail: 'Initiation pratique aux outils d’IA générative pour rédiger une lettre ou préparer un entretien.',
    badge: 'Accompagné',
  },
];

export function NumeriqueView({ onSubmitDemarche }: ServiceViewProps) {
  const [ressource, setRessource] = useState('Poste informatique équipé');
  const [dateCreneau, setDateCreneau] = useState('');
  const [horaire, setHoraire] = useState('14:00 - 16:00');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmitDemarche(
        'reservation_espace',
        `Réservation : ${ressource} (${dateCreneau || 'prochain créneau'}, ${horaire})`,
      );
      setConfirmation(
        `Votre réservation pour « ${ressource} » (${horaire}) est bien enregistrée.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="typo-h2 text-ink">Espace de Travail &amp; Accès Numérique</h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {EQUIPMENT_LIST.map((item) => (
          <Card key={item.name} surface="200" padding="md">
            <CardHeader>
              <Badge tone="brand">{item.badge}</Badge>
              <CardTitle>{item.name}</CardTitle>
              <CardDescription>{item.detail}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card surface="100" padding="lg">
        <CardHeader>
          <CardTitle>Réserver un créneau</CardTitle>
          <CardDescription>
            Choisissez l&apos;équipement ou la salle dont vous avez besoin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {confirmation && (
            <AlertBanner tone="success" className="mb-4" onDismiss={() => setConfirmation(null)}>
              {confirmation}
            </AlertBanner>
          )}
          <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <SelectField
                id="num-ressource"
                label="Équipement ou espace"
                value={ressource}
                onChange={(e) => setRessource(e.target.value)}
                options={[
                  { value: 'Poste informatique équipé', label: 'Poste informatique équipé' },
                  { value: 'Salle de coworking partenaire', label: 'Salle de coworking partenaire' },
                  { value: 'Atelier IA & recherche emploi', label: 'Atelier IA & recherche emploi' },
                ]}
              />
            </div>
            <TextField
              id="num-date"
              type="date"
              label="Date souhaitée"
              required
              value={dateCreneau}
              onChange={(e) => setDateCreneau(e.target.value)}
            />
            <SelectField
              id="num-horaire"
              label="Créneau horaire"
              value={horaire}
              onChange={(e) => setHoraire(e.target.value)}
              options={[
                { value: '09:30 - 11:30', label: '09h30 - 11h30' },
                { value: '14:00 - 16:00', label: '14h00 - 16h00' },
                { value: '16:30 - 18:30', label: '16h30 - 18h30' },
              ]}
            />
            <div className="sm:col-span-2">
              <Button type="submit" variant="cta" loading={submitting}>
                Réserver ce créneau
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
