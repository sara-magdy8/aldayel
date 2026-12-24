import { apiClient } from './api';

interface RawProspect {
  client_id: number;
  client_name: string;
  client_phone: string | null;
  matched: string[];
  prospect_id: number | null;
  added_by_name: string | null;
  added_at: string | null;
}

/** A عميل محتمل of a property: added by a user, suggested by preferences (sale only), or both. */
export interface Prospect {
  client_id: string;
  client_name: string;
  client_phone?: string;
  /** Labels of the preferences that agreed with the property; empty when only added by hand. */
  matched: string[];
  /** Set when a user added the client; missing for a pure suggestion. */
  prospect_id?: string;
  added_by_name?: string;
  /** Full ISO timestamp. */
  added_at?: string;
}

export const prospectsService = {
  /** GET /api/properties/{property}/prospects — manual additions first, then suggestions. */
  async list(propertyId: string): Promise<Prospect[]> {
    const raw = await apiClient.get<RawProspect[]>(`/properties/${propertyId}/prospects`);
    return raw.map(r => ({
      client_id: String(r.client_id),
      client_name: r.client_name,
      client_phone: r.client_phone || undefined,
      matched: r.matched,
      prospect_id: r.prospect_id != null ? String(r.prospect_id) : undefined,
      added_by_name: r.added_by_name ?? undefined,
      added_at: r.added_at ?? undefined,
    }));
  },

  /**
   * POST /api/properties/{property}/prospects — the backend records who added them
   * and when. `skipped` counts clients that were already on the property.
   */
  add(propertyId: string, clientIds: string[]): Promise<{ added: number; skipped: number }> {
    return apiClient.post<{ added: number; skipped: number }>(`/properties/${propertyId}/prospects`, { client_ids: clientIds });
  },

  /** DELETE /api/prospects/{prospect} */
  remove(prospectId: string): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(`/prospects/${prospectId}`);
  },
};
