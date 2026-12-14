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

const YOUTH_AIDS = [
  {
    title: 'Aide au permis de conduire (16-25 ans)',
    amount: "Jusqu'à 1 300 €",
    detail: 'Cumulable avec le CPF et les bourses communales via votre Mission Locale.',
  },
  {
    title: 'Pass Culture & équipements',
    amount: '150 € à 300 €',
    detail: 'Crédit dédié aux sorties culturelles, livres et matériel pratique dès 17-18 ans.',
  },
  {
    title: 'Erasmus+ & volontariat européen',
    amount: 'Prise en charge complète',
    detail: 'Stages professionnels, chantiers solidaires et missions de 2 semaines à 12 mois.',
  },
];

export function JeunesseView({ onSubmitDemarche }: ServiceViewProps) {
  const [atelier, setAtelier] = useState('Atelier CV minute et entretien');
  const [commune, setCommune] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmitDemarche(
        'preinscription_formation',
        `Hub Jeunesse : ${atelier} (${commune.trim() || '93'})`,
      );
      setConfirmation(
        `C'est noté : votre demande pour « ${atelier} » a été transmise au Hub Jeunesse.`,
      );
      setCommune('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="typo-h2 text-ink">Hub Jeunesse (16-25 ans)</h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {YOUTH_AIDS.map((aid) => (
          <Card key={aid.title} surface="200" padding="md">
            <CardHeader>
              <Badge tone="accent">{aid.amount}</Badge>
              <CardTitle>{aid.title}</CardTitle>
              <CardDescription>{aid.detail}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card surface="100" padding="lg">
        <CardHeader>
          <CardTitle>S&apos;inscrire à un atelier Hub Jeunesse</CardTitle>
          <CardDescription>
            Inscription simple en 2 étapes : choisissez votre atelier et votre ville.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {confirmation && (
            <AlertBanner tone="success" className="mb-4" onDismiss={() => setConfirmation(null)}>
              {confirmation}
            </AlertBanner>
          )}
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <SelectField
              id="jeunesse-atelier"
              label="Atelier souhaité"
              value={atelier}
              onChange={(e) => setAtelier(e.target.value)}
              options={[
                { value: 'Atelier CV minute et entretien', label: 'Atelier CV minute et entretien' },
                { value: 'Rencontre alternance 93', label: 'Rencontre alternance 93' },
                { value: 'Réunion Erasmus+ & volontariat', label: 'Réunion Erasmus+ & volontariat' },
              ]}
            />
            <TextField
              id="jeunesse-commune"
              label="Commune ou quartier"
              required
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              placeholder="Ex. Saint-Denis, Montreuil"
            />
            <Button type="submit" variant="cta" loading={submitting}>
              Confirmer mon intérêt
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
