import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import {
  Settings as SettingsIcon,
  Building2,
  Save,
  CheckCircle,
  MessageCircle,
  Smartphone,
} from 'lucide-react';
import { usePermissions } from '@/lib/permissions';
import BackButton from '@/components/BackButton';
import UpgradeButton from '@/components/UpgradeButton';
import { getBusinessData as getProfileData, updateBusinessData as setProfileData } from '@/lib/business-data';

import { authService } from '@/lib/auth-service';
import { businessRepository, type StoredBusiness } from '@/services/indexeddb/repositories/businessRepository';
import { sha256Hex, maskKey } from '@/lib/crypto';
import { senderConfigRepository } from '@/services/indexeddb/repositories/senderConfigRepository';
import { whatsappClient, smsClient } from '@/lib/channel-clients';
import { useRef, useMemo } from 'react';

// Helper validators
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
  const { toast } = useToast();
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
    if (testCountsRef.current.length >= 3) {
      toast({ title: 'Rate limit', description: 'Try again in a minute.' });
      return false;
    }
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
      toast({ title: 'Saved', description: 'Configuration saved. Please send a test to verify.' });
    } catch (e) {
      toast({ title: "Couldn't save. Check inputs and retry.", variant: 'destructive' as any });
    } finally {
      setSaving(false);
    }
  };

  const rotateKey = async (channel: 'whatsapp'|'sms') => {
    if (!record || !businessId) return;
    setSaving(true);
    try {
      const rec = { ...(record as any) } as StoredBusiness;
      if (channel === 'whatsapp') {
        rec.whatsapp_api_key_hash = await sha256Hex(waKey);
        rec.whatsapp_enabled = false;
        rec.whatsapp_last_verified_at = null;
      } else {
        rec.sms_api_key_hash = await sha256Hex(smsKey);
        rec.sms_enabled = false;
        rec.sms_last_verified_at = null;
      }
      await businessRepository.update(rec);
      setRecord(rec);
      await senderConfigRepository.logEvent({ businessId, channel, action: 'rotate', actorId: authService.getCurrentUser()?.id || 'system', metadata: {} });
      toast({ title: 'Key rotated', description: 'Re-verify before enabling.' });
    } catch (e) {
      toast({ title: 'Rotation failed', description: 'Check inputs and retry.', variant: 'destructive' as any });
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
      await senderConfigRepository.logEvent({ businessId, channel, action: 'send_test', actorId: authService.getCurrentUser()?.id || 'system', metadata: {} });
      await senderConfigRepository.logEvent({ businessId, channel, action: 'verify', actorId: authService.getCurrentUser()?.id || 'system', metadata: {} });
      toast({ title: 'Test sent', description: 'Verified. You can enable this sender now.' });
    } catch (e) {
      toast({ title: 'Test failed', description: `We’ll keep the sender disabled.`, variant: 'destructive' as any });
    } finally {
      setTesting(null);
    }
  };

  const toggleChannel = async (channel: 'whatsapp'|'sms', next: boolean) => {
    if (!record) return;
    const rec = { ...(record as any) } as StoredBusiness;
    if (channel==='whatsapp') {
      if (next && !waVerifiedRecently) { toast({ title: 'Blocked', description: 'Verify this sender in the last 30 days before enabling.' }); return; }
      rec.whatsapp_enabled = next;
      await senderConfigRepository.logEvent({ businessId, channel, action: next?'enable':'disable', actorId: authService.getCurrentUser()?.id || 'system', metadata: {} });
    } else {
      if (next && !smsVerifiedRecently) { toast({ title: 'Blocked', description: 'Verify this sender in the last 30 days before enabling.' }); return; }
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
              <Button variant="secondary" onClick={()=>rotateKey('whatsapp')} disabled={!isValidApiKey(waKey) || !isE164(waPhone) || saving}>Rotate Key</Button>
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
              <Button variant="secondary" onClick={()=>rotateKey('sms')} disabled={!isValidApiKey(smsKey) || !isE164(smsPhone) || saving}>Rotate Key</Button>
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

function BusinessProfileForm({ onDirtyChange, setSaveHandler }: { onDirtyChange?: (dirty: boolean) => void; setSaveHandler?: (fn: () => Promise<void>) => void; }) {
  const { toast } = useToast();
  const permissions = usePermissions();
  const authBiz = authService.getBusinessData();
  const businessId = authBiz?.id || '';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [bizType, setBizType] = useState('retailer');
  const [gst, setGst] = useState('');
  const [dirty, setDirty] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateProv, setStateProv] = useState('');
  const [pincode, setPincode] = useState('');
  const [country, setCountry] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [currency, setCurrency] = useState('INR');
  const [logoUrl, setLogoUrl] = useState<string | undefined>('');
  const [logoPreview, setLogoPreview] = useState<string | undefined>('');

  useEffect(() => {
    (async () => {
      try {
        const pd = getProfileData();
        setName(authBiz?.name || pd.name || '');
        setOwnerName((pd as any).owner || '');
        setBizType(((authBiz as any)?.type) || (pd as any).type || 'retailer');
        setGst((pd as any).gstNumber || '');
        setEmail(pd.email || '');
        setPhone(pd.phone || '');
        setTimezone(pd.timezone || 'Asia/Kolkata');
        setCurrency(pd.currency || 'INR');
        setCode(authBiz?.businessCode || '');
        setLogoUrl(pd.logoUrl || '');
        setLogoPreview(pd.logoUrl || '');
        const addr = (pd.address || '').trim();
        if (addr) {
          const parts = addr.split(',').map(s=>s.trim());
          setStreet(parts[0] || '');
          setCity(parts[1] || '');
          const sp = (parts[2] || '').split(' ').filter(Boolean);
          setStateProv(sp[0] || parts[2] || '');
          setPincode(parts[3] || '');
          setCountry(parts[4] || '');
        }
        setDirty(false);
        onDirtyChange?.(false);
      } finally {
        setLoading(false);
      }
    })();
  }, [businessId]);

  const onLogoFile = async (file: File) => {
    if (!file) return;
    const validTypes = ['image/png','image/jpeg','image/svg+xml'];
    if (!validTypes.includes(file.type)) { toast({ title: 'Invalid file type', description: 'Use PNG, JPG, or SVG', variant: 'destructive' as any }); return; }
    if (file.size > 2 * 1024 * 1024) { toast({ title: 'File too large', description: 'Max 2 MB', variant: 'destructive' as any }); return; }
    try {
      const dataUrl = await fileToSquareDataUrl(file, 256);
      setLogoPreview(dataUrl);
      setLogoUrl(dataUrl);
    } catch {
      toast({ title: 'Upload failed', description: 'Could not process image', variant: 'destructive' as any });
    }
  };

  const fileToSquareDataUrl = (file: File, size: number): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('ctx')); return; }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        canvas.width = size; canvas.height = size;
        ctx.fillStyle = '#fff'; ctx.fillRect(0,0,size,size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('img'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('read'));
    reader.readAsDataURL(file);
  });

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const address = [street, city, stateProv, pincode, country].filter(Boolean).join(', ');
      const recNow = businessId ? await businessRepository.findById(businessId) as StoredBusiness | undefined : undefined;
      const allotted = (recNow?.businessCode) || (authBiz as any)?.businessCode || '';
      if (code && allotted && code !== allotted) { toast({ title: 'Business Code mismatch. Please contact support.', variant: 'destructive' as any }); throw new Error('code_mismatch'); }
      setProfileData({ name, email, phone, address, timezone, currency, logoUrl, owner: ownerName, type: bizType, ...(gst ? { gstNumber: gst } : {}) } as any);
      // Update repo for identity
      if (businessId && recNow) {
        const updated: StoredBusiness = { ...recNow, name, ownerName: ownerName || recNow.ownerName, type: bizType, ...(logoUrl ? { logo_url: logoUrl as any } : {}) };
        await businessRepository.update(updated);
      }
      // Sync authService BUSINESS_DATA_KEY name/type if present
      try {
        const key = (authService as any).BUSINESS_DATA_KEY || 'business_profile';
        const raw = localStorage.getItem(key);
        if (raw) {
          const obj = JSON.parse(raw);
          obj.name = name;
          obj.type = bizType;
          localStorage.setItem(key, JSON.stringify(obj));
        }
      } catch {}
      setDirty(false);
      onDirtyChange?.(false);
      toast({ title: 'Profile saved' });
    } catch {
      toast({ title: "Couldn't save. Check inputs and retry.", variant: 'destructive' as any });
    } finally {
      setSaving(false);
    }
  };

  if (!permissions.hasPermission('manage_settings')) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="w-5 h-5" />
          Business Information
        </CardTitle>
        <CardDescription>Update your business details, logo, and contact information</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center ring-1 ring-gray-200">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <span className="text-gray-400 text-sm">No Logo</span>
              )}
            </div>
            <div className="space-x-2">
              <label className="inline-block">
                <input type="file" accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={e=>{ const f=e.target.files?.[0]; if (f) onLogoFile(f); }} />
                <Button type="button" variant="outline">Upload Logo</Button>
              </label>
              {logoPreview && (
                <>
                  <label className="inline-block">
                    <input type="file" accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={e=>{ const f=e.target.files?.[0]; if (f) onLogoFile(f); }} />
                    <Button type="button" variant="secondary">Replace</Button>
                  </label>
                  <Button type="button" variant="ghost" onClick={()=>{ setLogoPreview(''); setLogoUrl(''); }}>Remove</Button>
                </>
              )}
              <div className="text-xs text-gray-500 mt-1">PNG/JPG/SVG • Max 2 MB • 1:1 recommended</div>
            </div>
          </div>

          {/* Fields */}
          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="code">Business Code</Label>
              <Input id="code" value={code} readOnly />
            </div>
            <div>
              <Label htmlFor="name">Business Name</Label>
              <Input id="name" value={name} onChange={e=>setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="email">Business Email</Label>
              <Input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="phone">Business Phone</Label>
              <Input id="phone" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="street">Street</Label>
              <Input id="street" value={street} onChange={e=>setStreet(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="city">City</Label>
              <Input id="city" value={city} onChange={e=>setCity(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="state">State</Label>
              <Input id="state" value={stateProv} onChange={e=>setStateProv(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="pincode">Pincode</Label>
              <Input id="pincode" value={pincode} onChange={e=>setPincode(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="country">Country</Label>
              <Input id="country" value={country} onChange={e=>setCountry(e.target.value)} />
            </div>
            <div>
              <Label>Timezone</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={timezone} onChange={e=>setTimezone(e.target.value)}>
                <option value="Asia/Kolkata">Asia/Kolkata</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/London">Europe/London</option>
              </select>
            </div>
            <div>
              <Label>Base Currency</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={currency} onChange={e=>setCurrency(e.target.value)}>
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={handleSaveProfile} disabled={saving || loading}>{saving? 'Saving...':'Save Profile'}</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const permissions = usePermissions();
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!permissions.hasPermission('manage_settings')) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
            <p className="text-gray-500">You don't have permission to access business settings.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSave = async () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }, 1500);
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div>
          <BackButton className="mb-4" />
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-gray-500 to-gray-600 rounded-lg flex items-center justify-center">
              <SettingsIcon className="w-6 h-6 text-white" />
            </div>
            Business Settings
          </h1>
          <p className="text-gray-600 mt-1">Configure your business preferences and system settings</p>
        </div>

        <div className="flex items-center gap-3">
          {saved && (
            <Badge variant="default" className="bg-green-100 text-green-800">
              <CheckCircle className="w-4 h-4 mr-1" />
              Settings Saved
            </Badge>
          )}
          <span className="hidden md:inline-flex">{permissions.isOwner && <UpgradeButton />}</span>
          <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700">
            {isSaving ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Business Information */}
          <BusinessProfileForm />

          {/* Divider */}
          <div className="border-t border-gray-200" />

          {/* Business Sender Section */}
          <BusinessSenderSection />

        </div>

        {/* Sidebar Settings */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">Manage account and billing settings</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
