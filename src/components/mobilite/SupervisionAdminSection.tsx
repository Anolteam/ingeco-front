import { useMemo, useState, type FormEvent } from 'react';
import type {
  BonTransport,
  CreateBonTransportDTO,
  StatutTrajet,
  TrajetReservation,
} from '../../types/mobilite';
import {
  STATUT_TRAJET_META,
  extractIsoDate,
  formatDateHeureTrajet,
  formatEuro,
} from '../../utils/mobilite';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SelectField,
  TextField,
} from '../ui';
import { MobiliteMap } from './MobiliteMap';

const STATUS_OPTIONS: Array<{ value: StatutTrajet | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'Tous les statuts' },
  { value: 'en_attente', label: 'En attente' },
  { value: 'confirmee', label: 'Confirmée' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'terminee', label: 'Terminée' },
  { value: 'annulee', label: 'Annulée' },
];

function defaultVoucherExpiry(): string {
  const future = new Date();
  future.setDate(future.getDate() + 90);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}`;
}

export interface SupervisionAdminSectionProps {
  trajets: TrajetReservation[];
  pendingAction: boolean;
  showMap?: boolean;
  onSelectTrajet?: (trajet: TrajetReservation) => void;
  onCancelTrajet: (idTrajet: number) => Promise<TrajetReservation | undefined>;
  onIssueBon: (dto: CreateBonTransportDTO) => Promise<BonTransport | undefined>;
}

export function SupervisionAdminSection({
  trajets,
  pendingAction,
  showMap = true,
  onSelectTrajet,
  onCancelTrajet,
  onIssueBon,
}: SupervisionAdminSectionProps) {
  const [dateFilter, setDateFilter] = useState('');
  const [statutFilter, setStatutFilter] = useState<StatutTrajet | 'ALL'>('ALL');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showBonForm, setShowBonForm] = useState(false);

  const [usagerId, setUsagerId] = useState('1');
  const [montant, setMontant] = useState('10');
  const [expiration, setExpiration] = useState(defaultVoucherExpiry);
  const [structure, setStructure] = useState('INGECO Territoires 93');

  const kpis = useMemo(() => {
    const enAttente = trajets.filter((t) => t.statut_trajet === 'en_attente').length;
    const actives = trajets.filter(
      (t) => t.statut_trajet === 'confirmee' || t.statut_trajet === 'en_cours',
    ).length;
    const terminees = trajets.filter((t) => t.statut_trajet === 'terminee').length;
    return { total: trajets.length, enAttente, actives, terminees };
  }, [trajets]);

  const filtered = useMemo(() => {
    return trajets.filter((t) => {
      if (dateFilter && extractIsoDate(t.date_heure_depart) !== dateFilter) return false;
      if (statutFilter !== 'ALL' && t.statut_trajet !== statutFilter) return false;
      return true;
    });
  }, [trajets, dateFilter, statutFilter]);

  const selectedTrajet = useMemo(
    () => filtered.find((t) => t.id_trajet === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  const handleSelect = (trajet: TrajetReservation) => {
    setSelectedId(trajet.id_trajet);
    onSelectTrajet?.(trajet);
  };

  const handleIssueBon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const created = await onIssueBon({
      id_usager: Math.max(Number(usagerId) || 1, 1),
      montant_charge: Math.max(Number(montant) || 8, 1),
      date_expiration: expiration,
      nom_structure: structure.trim() || 'INGECO Territoires 93',
    });
    if (created) {
      setShowBonForm(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="typo-h3 text-ink">Supervision Administrateur</h3>
          <p className="text-xs tabular-nums text-ink-muted">
            {kpis.total} courses · {kpis.enAttente} en attente · {kpis.actives} actives ·{' '}
            {kpis.terminees} terminées
          </p>
        </div>
        <Button
          variant={showBonForm ? 'secondary' : 'cta'}
          size="sm"
          onClick={() => setShowBonForm((prev) => !prev)}
        >
          {showBonForm ? 'Fermer' : 'Attribuer un bon transport'}
        </Button>
      </div>

      {showBonForm && (
        <Card surface="200" padding="md">
          <CardHeader className="pb-2">
            <CardTitle>Attribuer un bon transport</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleIssueBon(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                id="bon-usager"
                type="number"
                min={1}
                label="ID usager"
                required
                value={usagerId}
                onChange={(e) => setUsagerId(e.target.value)}
              />
              <TextField
                id="bon-montant"
                type="number"
                min={1}
                label="Montant pris en charge (€)"
                required
                value={montant}
                onChange={(e) => setMontant(e.target.value)}
              />
              <TextField
                id="bon-exp"
                type="date"
                label="Date d'expiration"
                required
                value={expiration}
                onChange={(e) => setExpiration(e.target.value)}
              />
              <TextField
                id="bon-struct"
                label="Structure émettrice"
                required
                value={structure}
                onChange={(e) => setStructure(e.target.value)}
              />
              <div className="sm:col-span-2">
                <Button type="submit" variant="cta" loading={pendingAction}>
                  Émettre le bon transport
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField
          id="admin-filter-date"
          type="date"
          label="Filtrer par date de course"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        <SelectField
          id="admin-filter-statut"
          label="Filtrer par statut"
          value={statutFilter}
          onChange={(e) => setStatutFilter(e.target.value as StatutTrajet | 'ALL')}
          options={STATUS_OPTIONS}
        />
      </div>

      <div className={showMap ? 'grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start' : 'space-y-2.5'}>
        <ul className={showMap ? 'space-y-2.5 lg:col-span-5' : 'space-y-2.5'}>
          {filtered.map((trajet) => {
            const meta = STATUT_TRAJET_META[trajet.statut_trajet];
            const isSelected = selectedTrajet?.id_trajet === trajet.id_trajet;
            return (
              <li key={trajet.id_trajet}>
                <Card
                  surface={isSelected ? 'brand-soft' : '200'}
                  padding="sm"
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold tabular-nums text-ink">
                      {formatDateHeureTrajet(trajet.date_heure_depart)}
                    </span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="text-xs font-medium text-ink">
                    {trajet.adresse_depart} → {trajet.adresse_arrivee}
                  </p>
                  <p className="text-xs tabular-nums text-ink-muted">
                    Total {formatEuro(trajet.tarif_total)} · Reste {formatEuro(trajet.reste_a_charger_usager)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleSelect(trajet)}
                    >
                      Voir sur la carte
                    </Button>
                    {(trajet.statut_trajet === 'en_attente' ||
                      trajet.statut_trajet === 'confirmee') && (
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={pendingAction}
                        onClick={() => void onCancelTrajet(trajet.id_trajet)}
                      >
                        Annuler
                      </Button>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>

        {showMap && (
          <div className="lg:col-span-7">
            <MobiliteMap
              points={[]}
              itineraire={selectedTrajet?.itineraire ?? null}
              routeKey={selectedTrajet ? `admin-${selectedTrajet.id_trajet}` : 'admin-empty'}
              statutTrajet={selectedTrajet?.statut_trajet}
              nomChauffeur={selectedTrajet?.nom_chauffeur}
              mapAriaLabel="Carte de supervision admin"
            />
          </div>
        )}
      </div>
    </div>
  );
}
