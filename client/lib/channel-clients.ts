export type Channel = 'whatsapp' | 'sms';

export const whatsappClient = {
  async send(fromNumber: string, _apiKey: string | undefined, toNumber: string, payload: any) {
    await new Promise(r => setTimeout(r, 150));
    console.debug('[whatsappClient] send', { fromNumber, toNumber, payloadType: typeof payload });
    return { success: true } as const;
  }
};

export const smsClient = {
  async send(fromNumber: string, _apiKey: string | undefined, toNumber: string, text: string) {
    await new Promise(r => setTimeout(r, 120));
    console.debug('[smsClient] send', { fromNumber, toNumber, length: text.length });
    return { success: true } as const;
  }
};
