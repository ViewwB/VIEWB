import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  Settings as SettingsIcon,
  Building2,
  Save,
  CheckCircle,
  MessageCircle,
  Smartphone,
  Copy,
  Globe2,
  ShieldCheck,
  Database as DatabaseIcon,
  Bell,
  Download,
  UploadCloud,
  RefreshCcw,
  Lock,
  Users,
  Clock,
  HardDrive,
  Server,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import UpgradeButton from '@/components/UpgradeButton';
import { usePermissions } from '@/lib/permissions';
import { getBusinessData as getProfileData, updateBusinessData as setProfileData } from '@/lib/business-data';
import { authService } from '@/lib/auth-service';
import { businessRepository, type StoredBusiness } from '@/services/indexeddb/repositories/businessRepository';
import { sha256Hex } from '@/lib/crypto';
import { senderConfigRepository } from '@/services/indexeddb/repositories/senderConfigRepository';
import { whatsappClient, smsClient } from '@/lib/channel-clients';
import { dataManager } from '@/lib/data-manager';
import { activityLogRepository } from '@/services/indexeddb/repositories/activityLogRepository';

const BUSINESS_TYPES = [
  { label: 'Retailer', value: 'retailer' },
  { label: 'Manufacturer', value: 'manufacturer' },
];

const CURRENCY_OPTIONS = [
  { label: 'Indian Rupee (INR)', value: 'INR' },
  { label: 'US Dollar (USD)', value: 'USD' },
  { label: 'Euro (EUR)', value: 'EUR' },
  { label: 'British Pound (GBP)', value: 'GBP' },
];

const LANGUAGE_OPTIONS = [
  { label: 'English', value: 'en' },
  { label: 'Hindi', value: 'hi' },
];

const TIMEZONE_OPTIONS = [
  { label: 'Asia/Kolkata', value: 'Asia/Kolkata' },
  { label: 'UTC', value: 'UTC' },
  { label: 'America/New_York', value: 'America/New_York' },
  { label: 'Europe/London', value: 'Europe/London' },
];

const NOTIFICATION_PREFS_KEY = 'dashboard_notification_prefs_v2';

function isE164(phone: string) {
  return /^\+?[1-9]\d{7,14}$/.test((phone || '').replace(/\s+/g, ''));
}

function isValidApiKey(key: string) {
  return /^[A-Za-z0-9._-]{20,}$/.test(key || '');
}

function formatTimestamp(ts?: string | null) {
  if (!ts) return 'Never';
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return String(ts);
  }
}

function daysAgo(ts?: string | null) {
  if (!ts) return Infinity;
  const diff = Date.now() - new Date(ts).getTime();
  return Math.floor(diff / (24 * 60 * 60 * 1000));
}

type NotificationPrefs = {
  newOrders: boolean;
  lowStock: boolean;
  payments: boolean;
  system: boolean;
};

const defaultNotificationPrefs: NotificationPrefs = {
  newOrders: true,
  lowStock: true,
  payments: true,
  system: true,
};

function loadNotificationPrefs(): NotificationPrefs {
  try {
    const stored = localStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!stored) return defaultNotificationPrefs;
    return { ...defaultNotificationPrefs, ...JSON.parse(stored) };
  } catch {
    return defaultNotificationPrefs;
  }
}

function saveNotificationPrefs(prefs: NotificationPrefs) {
  localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
}

function BusinessProfileForm({
  onDirtyChange,
  onValidityChange,
  setSaveHandler,
  onSavingChange,
}: {
  onDirtyChange?: (dirty: boolean) => void;
  onValidityChange?: (valid: boolean) => void;
  setSaveHandler?: (fn: () => Promise<boolean>) => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { toast } = useToast();
  const permissions = usePermissions();
  const authBiz = authService.getBusinessData();
  const businessId = authBiz?.id || '';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [codeMismatch, setCodeMismatch] = useState(false);
  const [copied, setCopied] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [bizType, setBizType] = useState('retailer');
  const [gst, setGst] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateProv, setStateProv] = useState('');
  const [pincode, setPincode] = useState('');
  const [country, setCountry] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [currency, setCurrency] = useState('INR');
  const [language, setLanguage] = useState('en');
  const [logoUrl, setLogoUrl] = useState<string | undefined>('');
  const [logoPreview, setLogoPreview] = useState<string | undefined>('');

  const emailValid = !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const phoneValid = !phone || isE164(phone);
  const formValid = Boolean(code && name.trim() && ownerName.trim() && timezone && currency && !codeMismatch && emailValid && phoneValid);

  useEffect(() => {
    onValidityChange?.(formValid);
  }, [formValid, onValidityChange]);

  useEffect(() => {
    onSavingChange?.(saving);
  }, [saving, onSavingChange]);

  useEffect(() => {
    (async () => {
      try {
        const profile = getProfileData();
        const recNow = businessId ? ((await businessRepository.findById(businessId)) as StoredBusiness | undefined) : undefined;
        const allotted = recNow?.businessCode || (authBiz as any)?.businessCode || '';
        setCode(allotted);
        setCodeMismatch(false);
        if (authBiz?.businessCode && allotted && authBiz.businessCode !== allotted) {
          setCodeMismatch(true);
          toast({
            title: 'Business Code mismatch',
            description: 'Business code does not match the allotted code. Please contact support.',
            variant: 'destructive',
          });
        }
        setName(authBiz?.name || profile.name || '');
        setOwnerName((profile as any).owner || authBiz?.ownerName || '');
        setBizType(((authBiz as any)?.type) || (profile as any).type || 'retailer');
        setGst((profile as any).gstNumber || '');
        setEmail(profile.email || '');
        setPhone(profile.phone || '');
        setTimezone(profile.timezone || 'Asia/Kolkata');
        setCurrency(profile.currency || 'INR');
        setLanguage((profile as any).language || 'en');
        setLogoUrl(profile.logoUrl || '');
        setLogoPreview(profile.logoUrl || '');
        const addr = (profile.address || '').trim();
        if (addr) {
          const parts = addr.split(',').map((s) => s.trim());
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
  }, [businessId, authBiz, onDirtyChange, toast]);

  const markDirty = useCallback(() => {
    if (!dirty) {
      setDirty(true);
      onDirtyChange?.(true);
    }
  }, [dirty, onDirtyChange]);

  const fileToSquareDataUrl = (file: File, size: number): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('ctx'));
            return;
          }
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          canvas.width = size;
          canvas.height = size;
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/png'));
        };
        img.onerror = () => reject(new Error('img'));
        img.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error('read'));
      reader.readAsDataURL(file);
    });

  const onLogoFile = async (file: File) => {
    if (!file) return;
    const validTypes = ['image/png', 'image/jpeg', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      toast({ title: 'Invalid file type', description: 'Use PNG, JPG, or SVG', variant: 'destructive' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Max 2 MB', variant: 'destructive' });
      return;
    }
    try {
      const dataUrl = await fileToSquareDataUrl(file, 256);
      setLogoPreview(dataUrl);
      setLogoUrl(dataUrl);
      markDirty();
    } catch {
      toast({ title: 'Upload failed', description: 'Could not process image', variant: 'destructive' });
    }
  };

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Copy failed', description: 'Unable to copy the business code.', variant: 'destructive' });
    }
  };

  const handleSaveProfile = useCallback(async (): Promise<boolean> => {
    if (!businessId) {
      toast({ title: 'Business not found', description: 'Reload and try again.', variant: 'destructive' });
      return false;
    }
    setSaving(true);
    try {
      const address = [street, city, stateProv, pincode, country].filter(Boolean).join(', ');
      const recNow = (await businessRepository.findById(businessId)) as StoredBusiness | undefined;
      const allotted = recNow?.businessCode || (authBiz as any)?.businessCode || '';
      if (code && allotted && code !== allotted) {
        setCodeMismatch(true);
        toast({ title: 'Business Code mismatch. Please contact support.', variant: 'destructive' });
        return false;
      }
      setCodeMismatch(false);
      setProfileData({
        name,
        email,
        phone,
        address,
        timezone,
        currency,
        language,
        logoUrl,
        owner: ownerName,
        type: bizType,
        ...(gst ? { gstNumber: gst } : {}),
      } as any);
      if (businessId && recNow) {
        const updated: StoredBusiness = {
          ...recNow,
          name,
          ownerName: ownerName || recNow.ownerName,
          type: bizType,
          ...(logoUrl !== undefined ? { logo_url: logoUrl } : {}),
        };
        await businessRepository.update(updated);
      }
      try {
        const key = (authService as any).BUSINESS_DATA_KEY || 'business_profile';
        const raw = localStorage.getItem(key);
        if (raw) {
          const obj = JSON.parse(raw);
          obj.name = name;
          obj.type = bizType;
          obj.language = language;
          localStorage.setItem(key, JSON.stringify(obj));
        }
      } catch {}
      setDirty(false);
      onDirtyChange?.(false);
      toast({ title: 'Profile saved', description: 'Business details updated successfully.' });
      return true;
    } catch {
      toast({ title: "Couldn't save. Check inputs and retry.", variant: 'destructive' });
      return false;
    } finally {
      setSaving(false);
    }
  }, [authBiz, bizType, businessId, city, code, country, currency, gst, language, name, ownerName, phone, setProfileData, stateProv, street, timezone, logoUrl, onDirtyChange, toast]);

  useEffect(() => {
    setSaveHandler?.(() => handleSaveProfile);
  }, [handleSaveProfile, setSaveHandler]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" /> Business Information
          </CardTitle>
          <CardDescription>Loading business profile…</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" /> Business Information
          </CardTitle>
          <CardDescription>Update your business details, identity, and contact information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-4 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-blue-800">Business Code</p>
                <div className="mt-1 flex items-center gap-3">
                  <span className="text-2xl font-semibold tracking-wide text-blue-900">{code || '—'}</span>
                  <Badge variant="secondary" className="bg-white/90 text-blue-700">
                    Allotted
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-blue-700">Share this with staff for secure access. This code is read only.</p>
                {codeMismatch && (
                  <p className="mt-2 text-xs font-medium text-red-600">Business Code mismatch. Please contact support.</p>
                )}
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <Button type="button" variant="outline" onClick={handleCopy} className="gap-2">
                  <Copy className="h-4 w-4" />
                  {copied ? 'Copied' : 'Copy code'}
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center">
              <div className="h-24 w-24 overflow-hidden rounded-full border border-gray-200 bg-white shadow-sm">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-gray-400">No Logo</div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <label className="inline-block">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) onLogoFile(file);
                    }}
                  />
                  <Button type="button" variant="outline">
                    Upload Logo
                  </Button>
                </label>
                {logoPreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-sm text-blue-600 hover:text-blue-700"
                    onClick={() => {
                      setLogoPreview('');
                      setLogoUrl('');
                      markDirty();
                    }}
                  >
                    Remove logo
                  </Button>
                )}
              </div>
              <p className="text-xs text-gray-500">PNG/JPG/SVG • Max 2 MB • Square image recommended.</p>
              <p className="text-xs font-medium text-gray-600">This image will be used as your logo on invoices.</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="business-name">Business Name</Label>
                <Input
                  id="business-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    markDirty();
                  }}
                />
              </div>
              <div>
                <Label htmlFor="business-type">Business Type</Label>
                <select
                  id="business-type"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={bizType}
                  onChange={(event) => {
                    setBizType(event.target.value);
                    markDirty();
                  }}
                >
                  {BUSINESS_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="owner-name">Owner Name</Label>
                <Input
                  id="owner-name"
                  value={ownerName}
                  onChange={(event) => {
                    setOwnerName(event.target.value);
                    markDirty();
                  }}
                />
              </div>
              <div>
                <Label htmlFor="gst">GST Number</Label>
                <Input
                  id="gst"
                  value={gst}
                  onChange={(event) => {
                    setGst(event.target.value.trim().toUpperCase());
                    markDirty();
                  }}
                  placeholder="Optional"
                />
              </div>
              <div>
                <Label htmlFor="business-email">Business Email</Label>
                <Input
                  id="business-email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    markDirty();
                  }}
                  className={!emailValid ? 'border-red-500' : undefined}
                />
                {!emailValid && <p className="mt-1 text-xs text-red-600">Enter a valid email address.</p>}
              </div>
              <div>
                <Label htmlFor="business-phone">Business Phone</Label>
                <Input
                  id="business-phone"
                  inputMode="tel"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    markDirty();
                  }}
                  placeholder="+91XXXXXXXXXX"
                  className={!phoneValid ? 'border-red-500' : undefined}
                />
                {!phoneValid && <p className="mt-1 text-xs text-red-600">Enter a valid E.164 phone number.</p>}
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="street">Street</Label>
                <Input
                  id="street"
                  value={street}
                  onChange={(event) => {
                    setStreet(event.target.value);
                    markDirty();
                  }}
                />
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={city}
                  onChange={(event) => {
                    setCity(event.target.value);
                    markDirty();
                  }}
                />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={stateProv}
                  onChange={(event) => {
                    setStateProv(event.target.value);
                    markDirty();
                  }}
                />
              </div>
              <div>
                <Label htmlFor="pincode">Pincode</Label>
                <Input
                  id="pincode"
                  value={pincode}
                  onChange={(event) => {
                    setPincode(event.target.value);
                    markDirty();
                  }}
                />
              </div>
              <div>
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  value={country}
                  onChange={(event) => {
                    setCountry(event.target.value);
                    markDirty();
                  }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe2 className="w-5 h-5" /> Regional Settings
          </CardTitle>
          <CardDescription>Choose how currency, language, and time are presented.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="currency">Currency</Label>
            <select
              id="currency"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={currency}
              onChange={(event) => {
                setCurrency(event.target.value);
                markDirty();
              }}
            >
              {CURRENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="language">Language</Label>
            <select
              id="language"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={language}
              onChange={(event) => {
                setLanguage(event.target.value);
                markDirty();
              }}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="timezone">Timezone</Label>
            <select
              id="timezone"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={timezone}
              onChange={(event) => {
                setTimezone(event.target.value);
                markDirty();
              }}
            >
              {TIMEZONE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SecuritySettingsCard() {
  const { toast } = useToast();
  const permissions = usePermissions();
  const canEdit = permissions.isOwner || permissions.hasPermission('manage_settings');
  const biz = authService.getBusinessData();
  const businessId = biz?.id || '';
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [saving, setSaving] = useState(false);

  const isStrong = (s: string) => /[A-Z]/.test(s) && /[a-z]/.test(s) && /\d/.test(s) && s.length >= 8;
  const canSubmit = canEdit && isStrong(pw) && pw === pw2 && !saving;

  const onChangeStaffPassword = async () => {
    if (!businessId) {
      toast({ title: 'Business not found', variant: 'destructive' });
      return;
    }
    if (!isStrong(pw)) {
      toast({ title: 'Weak password', description: 'Use 8+ chars with upper, lower, and a number.', variant: 'destructive' });
      return;
    }
    if (pw !== pw2) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const rec = await businessRepository.findById(businessId);
      if (!rec) throw new Error('biz');
      const updated: StoredBusiness = { ...(rec as StoredBusiness), staffPasswordHash: await sha256Hex(pw) };
      await businessRepository.update(updated);
      await activityLogRepository.log({
        businessId,
        userId: authService.getCurrentUser()?.id || 'system',
        action: 'change_staff_password',
        details: { method: 'settings_page' },
      });
      setPw('');
      setPw2('');
      toast({ title: 'Staff password updated', description: 'All new staff sign-ins will use the new password.' });
    } catch {
      toast({ title: 'Update failed', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" /> Security Settings
        </CardTitle>
        <CardDescription>Manage passwords and access for your team.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 p-4">
          <div>
            <p className="text-sm font-medium text-gray-800">Owner Password</p>
            <p className="text-xs text-gray-500">Launch the owner password flow to update your credentials.</p>
          </div>
          <Button type="button" variant="outline" className="gap-2">
            <Lock className="h-4 w-4" /> Manage owner password
          </Button>
        </div>
        <div className="rounded-lg border border-gray-200 p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-800">Staff Password</p>
              <p className="text-xs text-gray-500">
                Set the default password staff members use to join your business. Strong passwords keep your team secure.
              </p>
            </div>
            <Badge variant="secondary" className="bg-blue-50 text-blue-700">
              Owner/Admin only
            </Badge>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="staff-password">New Staff Password</Label>
              <Input
                id="staff-password"
                type="password"
                placeholder="Enter new staff password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                disabled={!canEdit}
              />
              {!!pw && !isStrong(pw) && (
                <p className="mt-1 text-xs text-red-600">Use 8+ chars with upper, lower, and a number.</p>
              )}
            </div>
            <div>
              <Label htmlFor="staff-password-confirm">Confirm Password</Label>
              <Input
                id="staff-password-confirm"
                type="password"
                placeholder="Re-enter new staff password"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                disabled={!canEdit}
              />
              {!!pw2 && pw2 !== pw && (
                <p className="mt-1 text-xs text-red-600">Passwords do not match.</p>
              )}
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Users className="h-4 w-4 text-gray-400" />
              Password must be 8+ characters and include upper, lower, and numeric characters.
            </div>
            <Button type="button" className="gap-2" onClick={onChangeStaffPassword} disabled={!canSubmit}>
              <ShieldCheck className="h-4 w-4" /> {saving ? 'Updating…' : 'Change staff password'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DataManagementCard() {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const doExport = () => {
    try {
      const data = dataManager.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `business-data-${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: 'Export complete', description: 'Your data has been downloaded.' });
    } catch {
      toast({ title: 'Export failed', variant: 'destructive' });
    }
  };

  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      dataManager.importData(json);
      toast({ title: 'Import complete', description: 'Records imported successfully.' });
    } catch {
      toast({ title: 'Import failed', description: 'Invalid file format.', variant: 'destructive' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const doBackup = () => {
    try {
      const snap = dataManager.exportData();
      localStorage.setItem('business_backup_snapshot', JSON.stringify(snap));
      localStorage.setItem('business_last_backup', new Date().toISOString());
      toast({ title: 'Backup saved', description: 'Snapshot stored locally. You can restore anytime.' });
    } catch {
      toast({ title: 'Backup failed', variant: 'destructive' });
    }
  };

  const doRestore = () => {
    try {
      const raw = localStorage.getItem('business_backup_snapshot');
      if (!raw) {
        toast({ title: 'No backup found', variant: 'destructive' });
        return;
      }
      if (!confirm('Restore the latest backup? This will overwrite current data.')) return;
      const data = JSON.parse(raw);
      dataManager.importData(data);
      toast({ title: 'Restore complete', description: 'Data restored from backup.' });
    } catch {
      toast({ title: 'Restore failed', variant: 'destructive' });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DatabaseIcon className="w-5 h-5" /> Data Management
        </CardTitle>
        <CardDescription>Export, import, or restore your business data.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onImportFile} />
        <Button type="button" variant="outline" className="w-full justify-between" onClick={doExport}>
          <span className="flex items-center gap-2">
            <Download className="h-4 w-4" /> Export data
          </span>
          <span className="text-xs text-gray-500">Download JSON backup</span>
        </Button>
        <Button type="button" variant="outline" className="w-full justify-between" onClick={() => fileRef.current?.click()}>
          <span className="flex items-center gap-2">
            <UploadCloud className="h-4 w-4" /> Import records
          </span>
          <span className="text-xs text-gray-500">Upload products, customers, more</span>
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" className="w-full justify-between" onClick={doBackup}>
            <span className="flex items-center gap-2">
              <RefreshCcw className="h-4 w-4" /> Backup
            </span>
            <span className="text-xs text-gray-500">Save local snapshot</span>
          </Button>
          <Button type="button" variant="outline" className="w-full justify-between" onClick={doRestore}>
            <span className="flex items-center gap-2">
              <RefreshCcw className="h-4 w-4" /> Restore
            </span>
            <span className="text-xs text-gray-500">Restore last backup</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function NotificationSettingsCard() {
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const { toast } = useToast();

  const updatePref = (key: keyof NotificationPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    saveNotificationPrefs(next);
    toast({ title: 'Notification preference updated' });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="w-5 h-5" /> Notifications
        </CardTitle>
        <CardDescription>Decide which alerts your business receives.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {([
          ['newOrders', 'New Orders'],
          ['lowStock', 'Low Stock Alerts'],
          ['payments', 'Payment Updates'],
          ['system', 'System Updates'],
        ] as Array<[keyof NotificationPrefs, string]>).map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-gray-800">{label}</p>
              <p className="text-xs text-gray-500">Stay informed about {label.toLowerCase()} in real time.</p>
            </div>
            <Switch checked={prefs[key]} onCheckedChange={(value) => updatePref(key, value)} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function formatMB(value?: number) {
  if (!value) return '—';
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

function SystemStatusCard() {
  const [storage, setStorage] = useState<{ usage?: number; quota?: number }>({});
  const [lastBackup, setLastBackup] = useState<string>('Never');

  useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage.estimate().then(({ usage, quota }) => setStorage({ usage, quota })).catch(() => setStorage({}));
    }
    const stored = localStorage.getItem('business_last_backup');
    if (stored) {
      setLastBackup(new Date(stored).toLocaleString());
    }
  }, []);

  const appVersion = import.meta.env.VITE_APP_VERSION || '0.1.0';
  const buildMode = import.meta.env.MODE;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Server className="w-5 h-5" /> Version & System
        </CardTitle>
        <CardDescription>Track build, database, and storage health.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
          <HardDrive className="h-5 w-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium">Storage usage</p>
            <p className="text-xs text-gray-500">
              {formatMB(storage.usage)} of {formatMB(storage.quota)} used
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
          <Clock className="h-5 w-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium">Last backup</p>
            <p className="text-xs text-gray-500">{lastBackup}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 p-3">
          <DatabaseIcon className="h-5 w-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium">Application version</p>
            <p className="text-xs text-gray-500">
              {appVersion} • {buildMode}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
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
  const [testing, setTesting] = useState<'whatsapp' | 'sms' | null>(null);
  const [lastFallback, setLastFallback] = useState<any | null>(null);
  const [metrics, setMetrics] = useState<{ waSent: number; waBizPct: number; smsSent: number; smsBizPct: number }>({
    waSent: 0,
    waBizPct: 0,
    smsSent: 0,
    smsBizPct: 0,
  });
  const testCountsRef = useRef<{ t: number; ts: number }[]>([]);

  const canEdit = permissions.isOwner || permissions.hasPermission('manage_settings');

  useEffect(() => {
    (async () => {
      if (!businessId) return;
      const rec = (await businessRepository.findById(businessId)) as StoredBusiness | undefined;
      if (rec) {
        setRecord(rec);
        setWaPhone(rec.whatsapp_phone_e164 || '');
        setSmsPhone(rec.sms_phone_e164 || '');
        setWaEnabled(!!rec.whatsapp_enabled);
        setSmsEnabled(!!rec.sms_enabled);
      }
      const last = await senderConfigRepository.getLastFallback(businessId);
      setLastFallback(last || null);
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const events = await senderConfigRepository.listEvents(businessId, since);
      const wa = events.filter((event) => event.channel === 'whatsapp' && event.action === 'send_live');
      const sms = events.filter((event) => event.channel === 'sms' && event.action === 'send_live');
      const waBiz = wa.filter((event) => event.metadata?.used_business_sender).length;
      const smsBiz = sms.filter((event) => event.metadata?.used_business_sender).length;
      setMetrics({
        waSent: wa.length,
        waBizPct: wa.length ? Math.round((waBiz / wa.length) * 100) : 0,
        smsSent: sms.length,
        smsBizPct: sms.length ? Math.round((smsBiz / sms.length) * 100) : 0,
      });
    })();
  }, [businessId]);

  const waConnected = useMemo(
    () => Boolean(record?.whatsapp_phone_e164 && record?.whatsapp_api_key_hash),
    [record],
  );
  const smsConnected = useMemo(
    () => Boolean(record?.sms_phone_e164 && record?.sms_api_key_hash),
    [record],
  );
  const waVerifiedRecently = useMemo(() => daysAgo(record?.whatsapp_last_verified_at) <= 30, [record]);
  const smsVerifiedRecently = useMemo(() => daysAgo(record?.sms_last_verified_at) <= 30, [record]);

  const waSaveDisabled =
    !isE164(waPhone) || (!waKey && !record?.whatsapp_api_key_hash) || (!!waKey && !isValidApiKey(waKey));
  const smsSaveDisabled =
    !isE164(smsPhone) || (!smsKey && !record?.sms_api_key_hash) || (!!smsKey && !isValidApiKey(smsKey));

  const rlPassed = () => {
    const now = Date.now();
    testCountsRef.current = testCountsRef.current.filter((item) => now - item.ts < 60 * 1000);
    if (testCountsRef.current.length >= 3) {
      toast({ title: 'Rate limit', description: 'Try again in a minute.' });
      return false;
    }
    testCountsRef.current.push({ t: now, ts: now });
    return true;
  };

  const saveChannel = async (channel: 'whatsapp' | 'sms') => {
    if (!record || !businessId) return;
    setSaving(true);
    try {
      const updated: StoredBusiness = { ...record };
      if (channel === 'whatsapp') {
        updated.whatsapp_phone_e164 = waPhone.replace(/\s+/g, '');
        if (waKey) {
          updated.whatsapp_api_key_hash = await sha256Hex(waKey);
          (updated as any).whatsapp_api_key_tail = waKey.slice(-4);
        }
        if (!updated.whatsapp_api_key_hash) {
          toast({ title: 'Missing API key', description: 'Enter a WhatsApp API key before saving.', variant: 'destructive' });
          return;
        }
        updated.whatsapp_enabled = false;
        updated.whatsapp_last_verified_at = null;
      } else {
        updated.sms_phone_e164 = smsPhone.replace(/\s+/g, '');
        if (smsKey) {
          updated.sms_api_key_hash = await sha256Hex(smsKey);
          (updated as any).sms_api_key_tail = smsKey.slice(-4);
        }
        if (!updated.sms_api_key_hash) {
          toast({ title: 'Missing API key', description: 'Enter an SMS API key before saving.', variant: 'destructive' });
          return;
        }
        updated.sms_enabled = false;
        updated.sms_last_verified_at = null;
      }
      await businessRepository.update(updated);
      setRecord(updated);
      if (channel === 'whatsapp') {
        setWaKey('');
      } else {
        setSmsKey('');
      }
      await senderConfigRepository.logEvent({
        businessId,
        channel,
        action: 'save',
        actorId: authService.getCurrentUser()?.id || 'system',
        metadata: {},
      });
      toast({ title: 'Saved', description: 'Configuration saved. Please send a test to verify.' });
    } catch {
      toast({ title: "Couldn't save. Check inputs and retry.", variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const rotateKey = async (channel: 'whatsapp' | 'sms') => {
    if (!record || !businessId) return;
    setSaving(true);
    try {
      if (channel === 'whatsapp') {
        if (!isValidApiKey(waKey)) {
          toast({ title: 'Enter a new key', description: 'Provide a valid API key to rotate.', variant: 'destructive' });
          return;
        }
      } else if (!isValidApiKey(smsKey)) {
        toast({ title: 'Enter a new key', description: 'Provide a valid API key to rotate.', variant: 'destructive' });
        return;
      }
      const updated: StoredBusiness = { ...record };
      if (channel === 'whatsapp') {
        updated.whatsapp_api_key_hash = await sha256Hex(waKey);
        (updated as any).whatsapp_api_key_tail = waKey.slice(-4);
        updated.whatsapp_enabled = false;
        updated.whatsapp_last_verified_at = null;
      } else {
        updated.sms_api_key_hash = await sha256Hex(smsKey);
        (updated as any).sms_api_key_tail = smsKey.slice(-4);
        updated.sms_enabled = false;
        updated.sms_last_verified_at = null;
      }
      await businessRepository.update(updated);
      setRecord(updated);
      if (channel === 'whatsapp') {
        setWaKey('');
      } else {
        setSmsKey('');
      }
      await senderConfigRepository.logEvent({
        businessId,
        channel,
        action: 'rotate',
        actorId: authService.getCurrentUser()?.id || 'system',
        metadata: {},
      });
      toast({ title: 'Key rotated', description: 'Re-verify before enabling.' });
    } catch {
      toast({ title: 'Rotation failed', description: 'Check inputs and retry.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async (channel: 'whatsapp' | 'sms') => {
    if (!rlPassed()) return;
    setTesting(channel);
    try {
      const to = channel === 'whatsapp' ? waPhone : smsPhone;
      if (channel === 'whatsapp') {
        await whatsappClient.send(waPhone, undefined, to, { text: `Test message from ${biz?.name || 'Your Business'}` });
        const updated: StoredBusiness = { ...(record as StoredBusiness) };
        updated.whatsapp_last_verified_at = new Date().toISOString();
        await businessRepository.update(updated);
        setRecord(updated);
      } else {
        await smsClient.send(smsPhone, undefined, to, `Test message from ${biz?.name || 'Your Business'}`);
        const updated: StoredBusiness = { ...(record as StoredBusiness) };
        updated.sms_last_verified_at = new Date().toISOString();
        await businessRepository.update(updated);
        setRecord(updated);
      }
      await senderConfigRepository.logEvent({
        businessId,
        channel,
        action: 'send_test',
        actorId: authService.getCurrentUser()?.id || 'system',
        metadata: {},
      });
      await senderConfigRepository.logEvent({
        businessId,
        channel,
        action: 'verify',
        actorId: authService.getCurrentUser()?.id || 'system',
        metadata: {},
      });
      toast({ title: 'Test sent', description: 'Verified. You can enable this sender now.' });
    } catch {
      toast({ title: 'Test failed', description: 'We will keep the sender disabled.', variant: 'destructive' });
    } finally {
      setTesting(null);
    }
  };

  const toggleChannel = async (channel: 'whatsapp' | 'sms', next: boolean) => {
    if (!record) return;
    const updated: StoredBusiness = { ...record };
    if (channel === 'whatsapp') {
      if (next && !waVerifiedRecently) {
        toast({ title: 'Verification required', description: 'Verify this sender in the last 30 days before enabling.' });
        return;
      }
      updated.whatsapp_enabled = next;
      await senderConfigRepository.logEvent({
        businessId,
        channel,
        action: next ? 'enable' : 'disable',
        actorId: authService.getCurrentUser()?.id || 'system',
        metadata: {},
      });
    } else {
      if (next && !smsVerifiedRecently) {
        toast({ title: 'Verification required', description: 'Verify this sender in the last 30 days before enabling.' });
        return;
      }
      updated.sms_enabled = next;
      await senderConfigRepository.logEvent({
        businessId,
        channel,
        action: next ? 'enable' : 'disable',
        actorId: authService.getCurrentUser()?.id || 'system',
        metadata: {},
      });
    }
    await businessRepository.update(updated);
    setRecord(updated);
    setWaEnabled(!!updated.whatsapp_enabled);
    setSmsEnabled(!!updated.sms_enabled);
  };

  if (!canEdit) return null;

  const renderStatusRow = (channel: 'whatsapp' | 'sms') => {
    const connected = channel === 'whatsapp' ? waConnected : smsConnected;
    const verifiedAt = channel === 'whatsapp' ? record?.whatsapp_last_verified_at : record?.sms_last_verified_at;
    const enabled = channel === 'whatsapp' ? waEnabled : smsEnabled;

    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-gray-200 bg-white p-3 text-sm">
          <p className="text-xs text-gray-500">Connection</p>
          <p className="font-medium text-gray-800">{connected ? 'Connected' : 'Not Connected'}</p>
        </div>
        <div className="rounded-md border border-gray-200 bg-white p-3 text-sm">
          <p className="text-xs text-gray-500">Last verified</p>
          <p className="font-medium text-gray-800">{formatTimestamp(verifiedAt)}</p>
        </div>
        <div className="rounded-md border border-gray-200 bg-white p-3 text-sm">
          <p className="text-xs text-gray-500">Status</p>
          <p className="font-medium text-gray-800">{enabled ? 'Active' : 'Inactive'}</p>
        </div>
      </div>
    );
  };

  const waSavedTail = (record as any)?.whatsapp_api_key_tail;
  const smsSavedTail = (record as any)?.sms_api_key_tail;

  return (
    <section className="space-y-6">
      <Separator className="border-gray-200" />
      <div>
        <h2 className="text-2xl font-semibold text-gray-900">Business Sender IDs (One-time Setup)</h2>
        <p className="mt-1 text-sm text-gray-600">Configure WhatsApp and SMS senders used for invoices and notifications.</p>
      </div>
      {lastFallback && (
        <Alert>
          <AlertDescription>
            Used app default sender because {lastFallback?.metadata?.reason || 'business sender was inactive or unverified'}. Update or re-verify your business sender.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="space-y-8 p-6">
          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                <MessageCircle className="h-5 w-5 text-blue-600" /> Connect your WhatsApp
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label>Business WhatsApp Number</Label>
                <Input
                  type="tel"
                  placeholder="+91 9XXXXXXXXX"
                  value={waPhone}
                  onChange={(event) => setWaPhone(event.target.value)}
                />
                {!isE164(waPhone) && waPhone && <p className="mt-1 text-xs text-red-600">Enter a valid E.164 number.</p>}
              </div>
              <div>
                <Label>WhatsApp API Key</Label>
                <div className="flex gap-2">
                  <Input
                    type={waShow ? 'text' : 'password'}
                    placeholder={waSavedTail && !waKey ? `Saved ••••${waSavedTail}` : 'Enter API key'}
                    value={waKey}
                    onChange={(event) => setWaKey(event.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={() => setWaShow((prev) => !prev)}>
                    {waShow ? 'Hide' : 'Show'}
                  </Button>
                </div>
                {!!waKey && !isValidApiKey(waKey) && <p className="mt-1 text-xs text-red-600">Min 20 chars; A-Za-z0-9._-</p>}
                {!waKey && waSavedTail && <p className="mt-1 text-xs text-gray-500">Saved: ••••{waSavedTail}</p>}
              </div>
            </div>
            {renderStatusRow('whatsapp')}
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                <span>Invoices/notifications will be sent from this WhatsApp number once enabled.</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => saveChannel('whatsapp')} disabled={waSaveDisabled || saving}>
                  Save
                </Button>
                <Button
                  variant="outline"
                  onClick={() => sendTest('whatsapp')}
                  disabled={saving || testing === 'whatsapp' || !waConnected || Boolean(waKey)}
                >
                  Send Test Message
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => rotateKey('whatsapp')}
                  disabled={!isValidApiKey(waKey) || !isE164(waPhone) || saving}
                >
                  Rotate Key
                </Button>
                <div className="flex items-center gap-2">
                  <Switch checked={waEnabled} onCheckedChange={(value) => toggleChannel('whatsapp', value)} />
                  <span className="text-sm">Enable WhatsApp Sender</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-500">Need help? Call 9967832476. One-time setup.</p>
          </div>

          <Separator className="border-dashed" />

          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                <Smartphone className="h-5 w-5 text-blue-600" /> Connect your SMS
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label>Business SMS Number</Label>
                <Input
                  type="tel"
                  placeholder="+91 9XXXXXXXXX"
                  value={smsPhone}
                  onChange={(event) => setSmsPhone(event.target.value)}
                />
                {!isE164(smsPhone) && smsPhone && <p className="mt-1 text-xs text-red-600">Enter a valid E.164 number.</p>}
              </div>
              <div>
                <Label>SMS API Key</Label>
                <div className="flex gap-2">
                  <Input
                    type={smsShow ? 'text' : 'password'}
                    placeholder={smsSavedTail && !smsKey ? `Saved ••••${smsSavedTail}` : 'Enter API key'}
                    value={smsKey}
                    onChange={(event) => setSmsKey(event.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={() => setSmsShow((prev) => !prev)}>
                    {smsShow ? 'Hide' : 'Show'}
                  </Button>
                </div>
                {!!smsKey && !isValidApiKey(smsKey) && <p className="mt-1 text-xs text-red-600">Min 20 chars; A-Za-z0-9._-</p>}
                {!smsKey && smsSavedTail && <p className="mt-1 text-xs text-gray-500">Saved: ••••{smsSavedTail}</p>}
              </div>
            </div>
            {renderStatusRow('sms')}
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                <span>Invoices/notifications will be sent from this SMS number once enabled.</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => saveChannel('sms')} disabled={smsSaveDisabled || saving}>
                  Save
                </Button>
                <Button
                  variant="outline"
                  onClick={() => sendTest('sms')}
                  disabled={saving || testing === 'sms' || !smsConnected || Boolean(smsKey)}
                >
                  Send Test SMS
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => rotateKey('sms')}
                  disabled={!isValidApiKey(smsKey) || !isE164(smsPhone) || saving}
                >
                  Rotate Key
                </Button>
                <div className="flex items-center gap-2">
                  <Switch checked={smsEnabled} onCheckedChange={(value) => toggleChannel('sms', value)} />
                  <span className="text-sm">Enable SMS Sender</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-500">Need help? Call 9967832476. One-time setup.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Channel usage — last 7 days</CardTitle>
          <CardDescription>Monitor how frequently each sender is used.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-gray-600">WhatsApp sent</p>
            <p className="text-2xl font-semibold text-gray-900">
              {metrics.waSent}
              <span className="ml-2 text-sm font-normal text-gray-500">({metrics.waBizPct}% via business)</span>
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">SMS sent</p>
            <p className="text-2xl font-semibold text-gray-900">
              {metrics.smsSent}
              <span className="ml-2 text-sm font-normal text-gray-500">({metrics.smsBizPct}% via business)</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export default function SettingsPage() {
  const permissions = usePermissions();
  const [profileDirty, setProfileDirty] = useState(false);
  const [profileValid, setProfileValid] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const saveHandlerRef = useRef<() => Promise<boolean>>(async () => false);

  if (!permissions.hasPermission('manage_settings')) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <h3 className="mb-2 text-lg font-medium text-gray-900">Access Restricted</h3>
            <p className="text-gray-500">You don't have permission to access business settings.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSave = async () => {
    const success = await saveHandlerRef.current();
    if (success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const canSave = profileDirty && profileValid && !profileSaving;

  return (
    <div className="relative pb-32">
      <div className="p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <BackButton className="mb-4" />
            <h1 className="flex items-center gap-3 text-3xl font-bold text-gray-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-gray-500 to-gray-600">
                <SettingsIcon className="h-6 w-6 text-white" />
              </div>
              Business Settings
            </h1>
            <p className="mt-1 text-gray-600">Configure your business preferences, security, and communication settings.</p>
          </div>
          <div className="flex items-center gap-3">
            {saved && (
              <Badge variant="default" className="bg-green-100 text-green-800">
                <CheckCircle className="mr-1 h-4 w-4" /> Settings Saved
              </Badge>
            )}
            {permissions.isOwner && <UpgradeButton />}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <BusinessProfileForm
              onDirtyChange={setProfileDirty}
              onValidityChange={setProfileValid}
              onSavingChange={setProfileSaving}
              setSaveHandler={(fn) => {
                saveHandlerRef.current = fn;
              }}
            />
            <SecuritySettingsCard />
            <BusinessSenderSection />
          </div>

          <div className="space-y-6">
            <DataManagementCard />
            <NotificationSettingsCard />
            <SystemStatusCard />
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-gray-600">
            {profileDirty ? 'You have unsaved changes.' : 'All changes saved.'}
          </div>
          <Button
            onClick={handleSave}
            disabled={!canSave}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {profileSaving ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Saving…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Save className="h-4 w-4" /> Save Changes
              </span>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
