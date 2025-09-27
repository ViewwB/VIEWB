import { authService } from '@/lib/auth-service';
import { resolveSender } from '@/lib/sender-resolver';
import { whatsappClient } from '@/lib/channel-clients';
import { senderConfigRepository } from '@/services/indexeddb/repositories/senderConfigRepository';

export async function sendInvoiceViaWhatsApp(invoiceId: string, customerNumber: string): Promise<{ success: boolean; message: string }> {
  const user = authService.getCurrentUser();
  const biz = authService.getBusinessData();
  const businessId = biz?.id || 'unknown';
  const sender = await resolveSender('whatsapp', businessId);

  const payload = { type: 'invoice', invoiceId };
  const res = await whatsappClient.send(sender.from_number, undefined, customerNumber, payload);

  await senderConfigRepository.logEvent({
    businessId,
    channel: 'whatsapp',
    action: 'send_live',
    actorId: user?.id || 'system',
    metadata: { invoiceId, used_business_sender: sender.api_key_source === 'business', fallback_used: sender.fallback_used, reason: sender.reason }
  });

  if (sender.fallback_used) {
    await senderConfigRepository.logEvent({
      businessId,
      channel: 'whatsapp',
      action: 'fallback',
      actorId: user?.id || 'system',
      metadata: { reason: sender.reason }
    });
  }

  return { success: res.success, message: sender.fallback_used ? 'Sent via app default sender (business sender inactive or unverified)' : 'Sent via business sender' };
}
