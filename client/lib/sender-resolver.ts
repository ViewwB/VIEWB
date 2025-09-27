import { businessRepository, StoredBusiness } from '@/services/indexeddb/repositories/businessRepository';

export interface ResolvedSender {
  from_number: string;
  api_key?: string; // not stored client-side; placeholder for future secure retrieval
  api_key_source: 'business' | 'default';
  fallback_used: boolean;
  reason?: string;
}

const DAYS30 = 30 * 24 * 60 * 60 * 1000;

function isRecent(dateISO?: string | null): boolean {
  if (!dateISO) return false;
  const t = new Date(dateISO).getTime();
  return Date.now() - t <= DAYS30;
}

export async function resolveSender(channel: 'whatsapp' | 'sms', businessId: string): Promise<ResolvedSender> {
  const biz = await businessRepository.findById(businessId) as StoredBusiness | undefined;
  const globalDefaults = {
    whatsapp: { from: '+919999999999' },
    sms: { from: '+919999999998' },
  };
  if (!biz) {
    return { from_number: globalDefaults[channel].from, api_key_source: 'default', fallback_used: true, reason: 'business_not_found' };
  }
  if (channel === 'whatsapp') {
    const ok = !!biz.whatsapp_enabled && isRecent(biz.whatsapp_last_verified_at) && !!biz.whatsapp_phone_e164 && !!biz.whatsapp_api_key_hash;
    if (ok) {
      return { from_number: biz.whatsapp_phone_e164!, api_key_source: 'business', fallback_used: false };
    }
    return { from_number: globalDefaults.whatsapp.from, api_key_source: 'default', fallback_used: true, reason: !biz.whatsapp_enabled ? 'sender_disabled' : 'not_verified_recently' };
  } else {
    const ok = !!biz.sms_enabled && isRecent(biz.sms_last_verified_at) && !!biz.sms_phone_e164 && !!biz.sms_api_key_hash;
    if (ok) {
      return { from_number: biz.sms_phone_e164!, api_key_source: 'business', fallback_used: false };
    }
    return { from_number: globalDefaults.sms.from, api_key_source: 'default', fallback_used: true, reason: !biz.sms_enabled ? 'sender_disabled' : 'not_verified_recently' };
  }
}
