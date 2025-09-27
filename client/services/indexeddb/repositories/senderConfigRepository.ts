import { getDB } from '../db';

export interface SenderEvent {
  id: string;
  businessId: string;
  channel: 'whatsapp' | 'sms';
  action: 'save' | 'verify' | 'enable' | 'disable' | 'send_test' | 'fallback' | 'send_live' | 'rotate';
  actorId: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

function genId() { return `ev_${crypto.randomUUID()}`; }

export const senderConfigRepository = {
  async logEvent(evt: Omit<SenderEvent, 'id' | 'timestamp'> & { timestamp?: string }): Promise<SenderEvent> {
    const db = await getDB();
    const event: SenderEvent = { id: genId(), timestamp: evt.timestamp ?? new Date().toISOString(), ...evt } as any;
    await db.put('sender_config_events', event);
    return event;
  },
  async listEvents(businessId: string, sinceISO?: string): Promise<SenderEvent[]> {
    const db = await getDB();
    const all = (await db.getAll('sender_config_events')) as SenderEvent[];
    const since = sinceISO ? new Date(sinceISO).getTime() : 0;
    return all.filter(e => e.businessId === businessId && new Date(e.timestamp).getTime() >= since)
              .sort((a,b)=> new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },
  async getLastFallback(businessId: string): Promise<SenderEvent | undefined> {
    const evs = await this.listEvents(businessId);
    return evs.find(e => e.action === 'fallback');
  }
};
