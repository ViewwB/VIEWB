import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';

function isE164(phone: string) {
  return /^\+?[1-9]\d{7,14}$/.test((phone || '').replace(/\s+/g, ''));
}
function isValidApiKey(key: string) {
  return /^[A-Za-z0-9._-]{20,}$/.test(key || '');
}

function formatTimestamp(ts?: string | null) {
  if (!ts) return 'Never';
  try { return new Date(ts).toLocaleString(); } catch { return String(ts); }
}

function daysAgo(ts?: string | null) {
  if (!ts) return Infinity;
  const diff = Date.now() - new Date(ts).getTime();
  return Math.floor(diff / (24*60*60*1000));
}

function BusinessSenderSection() {
  const permissions = usePermissions();
  const biz = authService.getBusinessData();
  const businessId = biz?.id || '';
  const [record, setRecord] = useState<StoredBusiness | null>(null);
  const [waPhone, setWaPhone] = useState('');
  const [waKey, setWaKey] = useState('');
  const [smsPhone, setSmsPhone] = useState('');
  const [smsKey, setSmsKey] = useState('');
  const [waEnabled, setWaEnabled] = useState(false);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [waShow, setWaShow] = useState(false);
  const [smsShow, setSmsShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<'whatsapp'|'sms'|null>(null);
  const [lastFallback, setLastFallback] = useState<any | null>(null);
  const [metrics, setMetrics] = useState<{waSent:number; waBizPct:number; smsSent:number; smsBizPct:number}>({waSent:0, waBizPct:0, smsSent:0, smsBizPct:0});
  const testCountsRef = useRef<{t:number; ts:number}[]>([]);

  const canEdit = permissions.isOwner || permissions.hasPermission('manage_settings');

  useEffect(() => {
    (async () => {
      if (!businessId) return;
      const rec = await businessRepository.findById(businessId) as StoredBusiness | undefined;
      if (rec) {
        setRecord(rec);
        setWaPhone(rec.whatsapp_phone_e164 || '');
        setSmsPhone(rec.sms_phone_e164 || '');
        setWaEnabled(!!rec.whatsapp_enabled);
        setSmsEnabled(!!rec.sms_enabled);
      }
      const last = await senderConfigRepository.getLastFallback(businessId);
      setLastFallback(last || null);
      const since = new Date(Date.now() - 7*24*60*60*1000).toISOString();
      const evs = await senderConfigRepository.listEvents(businessId, since);
      const wa = evs.filter(e=>e.channel==='whatsapp' && e.action==='send_live');
      const sms = evs.filter(e=>e.channel==='sms' && e.action==='send_live');
      const waBiz = wa.filter(e=>e.metadata?.used_business_sender).length;
      const smsBiz = sms.filter(e=>e.metadata?.used_business_sender).length;
      setMetrics({ waSent: wa.length, waBizPct: wa.length? Math.round((waBiz/wa.length)*100):0, smsSent: sms.length, smsBizPct: sms.length? Math.round((smsBiz/sms.length)*100):0 });
    })();
  }, [businessId]);

  const waConnected = useMemo(()=> !!record?.whatsapp_phone_e164 && !!record?.whatsapp_api_key_hash, [record]);
  const smsConnected = useMemo(()=> !!record?.sms_phone_e164 && !!record?.sms_api_key_hash, [record]);
  const waVerifiedRecently = useMemo(()=> daysAgo(record?.whatsapp_last_verified_at) <= 30, [record]);
  const smsVerifiedRecently = useMemo(()=> daysAgo(record?.sms_last_verified_at) <= 30, [record]);

  const waSaveDisabled = !(isE164(waPhone) && isValidApiKey(waKey));
  const smsSaveDisabled = !(isE164(smsPhone) && isValidApiKey(smsKey));

  const rlPassed = () => {
    const now = Date.now();
    testCountsRef.current = testCountsRef.current.filter(x=> (now - x.ts) < 60*1000);
    if (testCountsRef.current.length >= 3) return false;
    testCountsRef.current.push({ t: now, ts: now });
    return true;
  };

  const saveChannel = async (channel: 'whatsapp'|'sms') => {
    if (!record || !businessId) return;
    setSaving(true);
    try {
      const rec = { ...(record as any) } as StoredBusiness;
      if (channel==='whatsapp') {
        rec.whatsapp_phone_e164 = waPhone.replace(/\s+/g,'');
        rec.whatsapp_api_key_hash = await sha256Hex(waKey);
        rec.whatsapp_enabled = false;
        rec.whatsapp_last_verified_at = null;
      } else {
        rec.sms_phone_e164 = smsPhone.replace(/\s+/g,'');
        rec.sms_api_key_hash = await sha256Hex(smsKey);
        rec.sms_enabled = false;
        rec.sms_last_verified_at = null;
      }
      await businessRepository.update(rec);
      setRecord(rec);
      await senderConfigRepository.logEvent({ businessId, channel, action: 'save', actorId: authService.getCurrentUser()?.id || 'system', metadata: {} });
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async (channel: 'whatsapp'|'sms') => {
    if (!rlPassed()) return;
    setTesting(channel);
    try {
      const to = channel==='whatsapp' ? waPhone : smsPhone;
      if (channel==='whatsapp') {
        await whatsappClient.send(waPhone, undefined, to, { text: `Test message from ${biz?.name || 'Your Business'}` });
        const rec = { ...(record as any) } as StoredBusiness; rec.whatsapp_last_verified_at = new Date().toISOString(); await businessRepository.update(rec); setRecord(rec);
      } else {
        await smsClient.send(smsPhone, undefined, to, `Test message from ${biz?.name || 'Your Business'}`);
        const rec = { ...(record as any) } as StoredBusiness; rec.sms_last_verified_at = new Date().toISOString(); await businessRepository.update(rec); setRecord(rec);
      }
      await senderConfigRepository.logEvent({ businessId, channel, action: 'verify', actorId: authService.getCurrentUser()?.id || 'system', metadata: {} });
    } finally {
      setTesting(null);
    }
  };

  const toggleChannel = async (channel: 'whatsapp'|'sms', next: boolean) => {
    if (!record) return;
    const rec = { ...(record as any) } as StoredBusiness;
    if (channel==='whatsapp') {
      if (next && !waVerifiedRecently) { alert('Verify this sender in the last 30 days before enabling.'); return; }
      rec.whatsapp_enabled = next;
      await senderConfigRepository.logEvent({ businessId, channel, action: next?'enable':'disable', actorId: authService.getCurrentUser()?.id || 'system', metadata: {} });
    } else {
      if (next && !smsVerifiedRecently) { alert('Verify this sender in the last 30 days before enabling.'); return; }
      rec.sms_enabled = next;
      await senderConfigRepository.logEvent({ businessId, channel, action: next?'enable':'disable', actorId: authService.getCurrentUser()?.id || 'system', metadata: {} });
    }
    await businessRepository.update(rec);
    setRecord(rec);
    setWaEnabled(!!rec.whatsapp_enabled);
    setSmsEnabled(!!rec.sms_enabled);
  };

  if (!canEdit) return null;

  return (
    <div className="space-y-6">
      {lastFallback && (
        <Alert>
          <AlertDescription>
            Used app default sender because {lastFallback?.metadata?.reason || 'business sender is not active or verified'}.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><MessageCircle className="w-5 h-5" /> Connect your WhatsApp</CardTitle>
            <CardDescription>Invoices/notifications will be sent from this WhatsApp number once enabled.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Business WhatsApp Number</Label>
                <Input type="tel" placeholder="+91 9XXXXXXXXX" value={waPhone} onChange={(e)=>setWaPhone(e.target.value)} />
                {!isE164(waPhone) && waPhone && <p className="text-xs text-red-600 mt-1">Enter a valid E.164 number</p>}
              </div>
              <div>
                <Label>WhatsApp API Key</Label>
                <div className="flex gap-2">
                  <Input type={waShow ? 'text':'password'} placeholder="Enter API Key" value={waKey} onChange={(e)=>setWaKey(e.target.value)} />
                  <Button type="button" variant="outline" onClick={()=>setWaShow(s=>!s)}>{waShow? 'Hide':'Show'}</Button>
                  <Button type="button" variant="outline" onClick={()=>navigator.clipboard.writeText(waKey)} disabled={!waKey}>Copy</Button>
                </div>
                {!isValidApiKey(waKey) && waKey && <p className="text-xs text-red-600 mt-1">Min 20 chars; A-Za-z0-9._-</p>}
                {record?.whatsapp_api_key_hash && !waKey && <p className="text-xs text-gray-500 mt-1">Saved: {maskKey(''+record.whatsapp_api_key_hash)}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant={waConnected? 'default':'secondary'}>{waConnected? 'Connected':'Not Connected'}</Badge>
              <Badge variant="outline">Last verified at — {formatTimestamp(record?.whatsapp_last_verified_at)}</Badge>
              <Badge variant={waEnabled? 'default':'secondary'}>{waEnabled? 'Active':'Inactive'}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={()=>saveChannel('whatsapp')} disabled={waSaveDisabled || saving}>Save</Button>
              <Button variant="outline" onClick={()=>sendTest('whatsapp')} disabled={saving || testing==='whatsapp' || !waConnected}>Send Test Message</Button>
              <div className="ml-auto flex items-center gap-2">
                <Switch checked={waEnabled} onCheckedChange={(v)=>toggleChannel('whatsapp', v)} />
                <span className="text-sm">Enable WhatsApp Sender</span>
              </div>
            </div>
            <p className="text-xs text-gray-500">Need help? Call support at 9967832476. One-time setup.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Smartphone className="w-5 h-5" /> Connect your SMS</CardTitle>
            <CardDescription>Invoices/notifications will be sent from this SMS number once enabled.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Business SMS Number</Label>
                <Input type="tel" placeholder="+91 9XXXXXXXXX" value={smsPhone} onChange={(e)=>setSmsPhone(e.target.value)} />
                {!isE164(smsPhone) && smsPhone && <p className="text-xs text-red-600 mt-1">Enter a valid E.164 number</p>}
              </div>
              <div>
                <Label>SMS API Key</Label>
                <div className="flex gap-2">
                  <Input type={smsShow ? 'text':'password'} placeholder="Enter API Key" value={smsKey} onChange={(e)=>setSmsKey(e.target.value)} />
                  <Button type="button" variant="outline" onClick={()=>setSmsShow(s=>!s)}>{smsShow? 'Hide':'Show'}</Button>
                  <Button type="button" variant="outline" onClick={()=>navigator.clipboard.writeText(smsKey)} disabled={!smsKey}>Copy</Button>
                </div>
                {!isValidApiKey(smsKey) && smsKey && <p className="text-xs text-red-600 mt-1">Min 20 chars; A-Za-z0-9._-</p>}
                {record?.sms_api_key_hash && !smsKey && <p className="text-xs text-gray-500 mt-1">Saved: {maskKey(''+record.sms_api_key_hash)}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant={smsConnected? 'default':'secondary'}>{smsConnected? 'Connected':'Not Connected'}</Badge>
              <Badge variant="outline">Last verified at — {formatTimestamp(record?.sms_last_verified_at)}</Badge>
              <Badge variant={smsEnabled? 'default':'secondary'}>{smsEnabled? 'Active':'Inactive'}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={()=>saveChannel('sms')} disabled={smsSaveDisabled || saving}>Save</Button>
              <Button variant="outline" onClick={()=>sendTest('sms')} disabled={saving || testing==='sms' || !smsConnected}>Send Test SMS</Button>
              <div className="ml-auto flex items-center gap-2">
                <Switch checked={smsEnabled} onCheckedChange={(v)=>toggleChannel('sms', v)} />
                <span className="text-sm">Enable SMS Sender</span>
              </div>
            </div>
            <p className="text-xs text-gray-500">Need help? Call support at 9967832476. One-time setup.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Last 7 days</CardTitle>
          <CardDescription>Channel usage</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-600">WhatsApp sent</div>
            <div className="text-2xl font-semibold">{metrics.waSent} <span className="text-sm font-normal text-gray-500">({metrics.waBizPct}% via business)</span></div>
          </div>
          <div>
            <div className="text-sm text-gray-600">SMS sent</div>
            <div className="text-2xl font-semibold">{metrics.smsSent} <span className="text-sm font-normal text-gray-500">({metrics.smsBizPct}% via business)</span></div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
