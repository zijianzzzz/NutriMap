export interface Store {
  store_id: number;
  store_name: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  latitude?: number;
  longitude?: number;
  distance_km?: number | null;
}
