import { apiClient } from './api';

/** نوع السوم — mirrors the tinyint the backend stores (0=>مباشر, 1=>غير مباشر). */
export type SoumType = 'مباشر' | 'غير مباشر';

/** The only type that carries broker data. */
export const SOUM_TYPE_INDIRECT: SoumType = 'غير مباشر';

export const SOUM_TYPES: SoumType[] = ['مباشر', SOUM_TYPE_INDIRECT];

// ── Backend raw shape ──────────────────────────────────────────────────────

interface RawSoum {
  id: number;
  property_id: number;
  client_id: number | null;
  client_name: string | null;
  /** `date` cast — arrives as a full ISO timestamp, not YYYY-MM-DD. */
  soum_date: string;
  /** `decimal:3` cast — Laravel hands this back as a string. */
  amount: string | number;
  soum_type: SoumType;
  broker_id: number | null;
  broker_name: string | null;
  broker_phone: string | null;
  created_by_name: string | null;
  created_at: string;
}

// ── Normalised shape ───────────────────────────────────────────────────────

export interface Soum {
  id: string;
  property_id: string;
  /** اسم السوام — the bidding client. Optional on غير مباشر bids, and missing on old unlinked ones. */
  client_id?: string;
  client_name?: string;
  /** YYYY-MM-DD, ready for an `<input type="date">`. */
  soum_date: string;
  amount: number;
  soum_type: SoumType;
  /** الوسيط — a client of type وسيط, on غير مباشر bids only. Missing on old bids that carry only a typed name. */
  broker_id?: string;
  broker_name?: string;
  broker_phone?: string;
  /** Name of the user who recorded the bid; missing for bids predating created_by. */
  created_by_name?: string;
  /** Full ISO timestamp of when the bid was recorded. */
  created_at: string;
}

function normalise(raw: RawSoum): Soum {
  return {
    id: String(raw.id),
    property_id: String(raw.property_id),
    client_id: raw.client_id != null ? String(raw.client_id) : undefined,
    client_name: raw.client_name ?? undefined,
    soum_date: raw.soum_date ? raw.soum_date.slice(0, 10) : '',
    amount: Number(raw.amount),
    soum_type: raw.soum_type,
    broker_id: raw.broker_id != null ? String(raw.broker_id) : undefined,
    broker_name: raw.broker_name ?? undefined,
    broker_phone: raw.broker_phone ?? undefined,
    created_by_name: raw.created_by_name ?? undefined,
    created_at: raw.created_at,
  };
}

// ── DTO ────────────────────────────────────────────────────────────────────

export interface SoumFormData {
  /** اسم السوام — required for مباشر, optional for غير مباشر; '' means no pick. */
  client_id: string;
  /** Display only — the picker's label for client_id. Ignored by the backend. */
  client_name?: string;
  soum_date: string;
  amount: number;
  /** '' only until the user picks a type on a new bid. */
  soum_type: SoumType | '';
  /** Required by the backend when soum_type is غير مباشر, ignored otherwise. '' means no pick. */
  broker_id: string;
  /** Display only — the picked broker's name and phone. Ignored by the backend. */
  broker_name?: string;
  broker_phone?: string;
}

// ── Service ────────────────────────────────────────────────────────────────

export const soumsService = {
  /** GET /api/properties/{property}/soums — newest first. */
  async list(propertyId: string): Promise<Soum[]> {
    const raw = await apiClient.get<RawSoum[]>(`/properties/${propertyId}/soums`);
    return raw.map(normalise);
  },

  /** POST /api/properties/{property}/soums */
  async create(propertyId: string, data: SoumFormData): Promise<Soum> {
    const raw = await apiClient.post<RawSoum>(`/properties/${propertyId}/soums`, data);
    return normalise(raw);
  },

  /** PUT /api/soums/{soum} — the form submits every field, so this is a full replace. */
  async update(soumId: string, data: SoumFormData): Promise<Soum> {
    const raw = await apiClient.put<RawSoum>(`/soums/${soumId}`, data);
    return normalise(raw);
  },

  /** DELETE /api/soums/{soum} — a real delete; the row is gone. */
  remove(soumId: string): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(`/soums/${soumId}`);
  },
};
