import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LocateFixed } from 'lucide-react';
import type {
  DiagnosticMobilite,
  DiagnosticMobiliteCreateDTO,
  StatutInsertionDiagnostic,
} from '../../types/mobilite';
import { NIVEAU_FREIN_META, STATUT_INSERTION_LABELS } from '../../utils/mobilite';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CheckboxField,
  SelectField,
  TextField,
} from '../ui';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import { MobiliteMap } from './MobiliteMap';

export interface DiagnosticMobiliteSectionProps {
  latestDiagnostic: DiagnosticMobilite | null;
  myDiagnostics: DiagnosticMobilite[];
  pendingAction: boolean;
  showMap?: boolean;
  defaultDepartAddress?: string;
  onUseMyLocation?: () => void;
  onRunDiagnostic: (dto: DiagnosticMobiliteCreateDTO) => Promise<DiagnosticMobilite>;
  onBookForDiagnostic: (depart: string, arrivee: string, formation: string) => void;
}

export function DiagnosticMobiliteSection({
  latestDiagnostic,
  myDiagnostics,
  pendingAction,
  showMap = true,
  defaultDepartAddress = '',
  onUseMyLocation,
  onRunDiagnostic,
  onBookForDiagnostic,
}: DiagnosticMobiliteSectionProps) {
  const [adresseDepart, setAdresseDepart] = useState(defaultDepartAddress);
  const userEditedDepartRef = useRef(false);

  useEffect(() => {
    if (defaultDepartAddress && !userEditedDepartRef.current && !adresseDepart) {
      setAdresseDepart(defaultDepartAddress);
    }
  }, [defaultDepartAddress, adresseDepart]);
  const [adresseDestination, setAdresseDestination] = useState('');
  const [intituleFormation, setIntituleFormation] = useState('');
  const [statutInsertion, setStatutInsertion] =
    useState<StatutInsertionDiagnostic>('jeune_16_25');
  const [horairesDecales, setHorairesDecales] = useState(false);
  const [permisB, setPermisB] = useState(false);
  const [vehiculePersonnel, setVehiculePersonnel] = useState(false);
  const [besoinPmr, setBesoinPmr] = useState(false);

  const displayed = latestDiagnostic ?? myDiagnostics[0] ?? null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onRunDiagnostic({
      adresse_depart: adresseDepart.trim(),
      adresse_destination_formation: adresseDestination.trim(),
      intitule_formation: intituleFormation.trim(),
      horaires_decales: horairesDecales,
      permis_b: permisB,
      vehicule_personnel: vehiculePersonnel,
      besoin_pmr: besoinPmr,
      statut_insertion: statutInsertion,
    });
  };

  return (
    <div className="space-y-4">
      <Card surface="200" padding="md">
        <CardHeader className="pb-2">
          <CardTitle>Diagnostic mobilité formation</CardTitle>
        </CardHeader>

        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <AddressAutocompleteInput
                id="diag-depart"
                label="Adresse de départ"
                required
                value={adresseDepart}
                onChange={(val) => {
                  userEditedDepartRef.current = true;
                  setAdresseDepart(val);
                }}
                placeholder="Ex. 12 Rue de la République, Saint-Denis"
              />
              {onUseMyLocation && (
                <button
                  type="button"
                  onClick={() => {
                    if (defaultDepartAddress) {
                      userEditedDepartRef.current = false;
                      setAdresseDepart(defaultDepartAddress);
                    } else {
                      userEditedDepartRef.current = false;
                      onUseMyLocation();
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  <LocateFixed size={13} strokeWidth={1.75} aria-hidden="true" />
                  <span>Utiliser ma position</span>
                </button>
              )}
            </div>
            <AddressAutocompleteInput
              id="diag-dest"
              label="Lieu de la formation"
              required
              value={adresseDestination}
              onChange={setAdresseDestination}
              placeholder="Ex. Zone industrielle Paris Nord 2, Villepinte"
            />
            <TextField
              id="diag-form"
              label="Intitulé de la formation"
              required
              value={intituleFormation}
              onChange={(e) => setIntituleFormation(e.target.value)}
              placeholder="Ex. CAP Logistique"
            />
            <SelectField
              id="diag-statut"
              label="Votre situation"
              value={statutInsertion}
              onChange={(e) => setStatutInsertion(e.target.value as StatutInsertionDiagnostic)}
              options={(Object.keys(STATUT_INSERTION_LABELS) as StatutInsertionDiagnostic[]).map(
                (key) => ({
                  value: key,
                  label: STATUT_INSERTION_LABELS[key],
                }),
              )}
            />

            <div className="grid grid-cols-1 gap-1 sm:col-span-2 sm:grid-cols-2">
              <CheckboxField
                label="Horaires décalés (tôt le matin ou tard le soir)"
                checked={horairesDecales}
                onChange={setHorairesDecales}
              />
              <CheckboxField label="J'ai le permis B" checked={permisB} onChange={setPermisB} />
              <CheckboxField
                label="J'ai un véhicule personnel"
                checked={vehiculePersonnel}
                onChange={setVehiculePersonnel}
              />
              <CheckboxField
                label="Besoin d'accessibilité PMR"
                checked={besoinPmr}
                onChange={setBesoinPmr}
              />
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" variant="cta" fullWidth loading={pendingAction}>
                Lancer mon diagnostic mobilité
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {displayed && (
        <Card surface="200" padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="typo-h3 text-ink">{displayed.intitule_formation}</h4>
            <Badge tone={NIVEAU_FREIN_META[displayed.niveau_frein].tone}>
              Niveau de frein : {NIVEAU_FREIN_META[displayed.niveau_frein].label}
            </Badge>
          </div>

          {showMap && <MobiliteMap points={[]} itineraire={displayed.itineraire} />}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Card surface="100" padding="sm">
              <h5 className="text-xs font-semibold text-ink">Freins identifiés</h5>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-ink-muted">
                {displayed.freins_identifies.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </Card>
            <Card surface="300" padding="sm">
              <h5 className="text-xs font-semibold text-ink">Solutions recommandées</h5>
              <ul className="mt-1.5 space-y-1.5 text-xs text-ink">
                {displayed.solutions_recommandees.map((sol) => (
                  <li key={sol.titre}>
                    <strong>{sol.titre} :</strong> {sol.description}
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Button
            variant="cta"
            fullWidth
            onClick={() =>
              onBookForDiagnostic(
                displayed.adresse_depart,
                displayed.adresse_destination_formation,
                displayed.intitule_formation,
              )
            }
          >
            Réserver un trajet solidaire pour cette formation
          </Button>
        </Card>
      )}
    </div>
  );
}
