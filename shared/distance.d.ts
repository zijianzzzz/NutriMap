export interface Origin {
  latitude: number;
  longitude: number;
}

export function parseOrigin(latitude: unknown, longitude: unknown): Origin | null;
export function rankStores<T extends { latitude?: unknown; longitude?: unknown }>(
  stores: T[], origin: Origin | null
): Array<T & { distance_km?: number | null }>;
