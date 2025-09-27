import { getDB } from '../db';

export interface ActivityLogEntry {
  id: string;
  businessId: string;
  userId: string;
  action: string;
  timestamp: string;
  details?: Record<string, any>;
}

function genId() { return `al_${crypto.randomUUID()}`; }

export const activityLogRepository = {
  async log(evt: Omit<ActivityLogEntry, 'id' | 'timestamp'> & { timestamp?: string }): Promise<ActivityLogEntry> {
    const db = await getDB();
    const entry: ActivityLogEntry = { id: genId(), timestamp: evt.timestamp ?? new Date().toISOString(), ...evt } as any;
    await db.put('activity_logs', entry);
    return entry;
  },

  async list(businessId: string, sinceISO?: string): Promise<ActivityLogEntry[]> {
    const db = await getDB();
    const all = (await db.getAll('activity_logs')) as ActivityLogEntry[];
    const since = sinceISO ? new Date(sinceISO).getTime() : 0;
    return all
      .filter(e => e.businessId === businessId && new Date(e.timestamp).getTime() >= since)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
};
