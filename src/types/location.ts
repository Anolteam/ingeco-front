export type LocationCategory =
  | 'hub_jeunesse'
  | 'espace_numerique'
  | 'proximite'
  | 'formation'
  | 'entrepreneuriat';

export interface LocationPoint {
  id: string;
  name: string;
  category: LocationCategory;
  address: string;
  latitude: number;
  longitude: number;
  description?: string | null;
  city?: string;
  postal_code?: string;
}
