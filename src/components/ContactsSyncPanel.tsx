import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { RefreshCw, Search, Smartphone, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

export type AppContact = { id: string; name: string; phone_number: string };
export type DeviceContact = { id: string; name: string; phoneNumber: string | null };

function normalizePhone(phone: string) {
  return phone.replace(/[\s\-().]/g, '').trim();
}

export function ContactsSyncPanel(props: {
  isNative: boolean;
  hasContactsPermission: boolean;
  requestContactsPermission: () => Promise<boolean>;
  fetchDeviceContacts: () => Promise<DeviceContact[]>;
  deviceContacts: DeviceContact[];
  appContacts: AppContact[];
  userId: string;
  onAppContactsRefresh: () => void;
}) {
  const {
    isNative,
    hasContactsPermission,
    requestContactsPermission,
    fetchDeviceContacts,
    deviceContacts,
    appContacts,
    userId,
    onAppContactsRefresh,
  } = props;

  const [syncing, setSyncing] = useState(false);
  const [query, setQuery] = useState('');

  const filteredDeviceContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return deviceContacts;
    return deviceContacts.filter((c) => c.name.toLowerCase().includes(q));
  }, [deviceContacts, query]);

  const handleSyncFromDevice = async () => {
    if (!isNative) {
      toast.info('Install the Android app to sync device contacts.');
      return;
    }

    setSyncing(true);
    try {
      const granted = hasContactsPermission || (await requestContactsPermission());
      if (!granted) {
        toast.error('Contacts permission is required to sync.');
        return;
      }

      const latestDeviceContacts = await fetchDeviceContacts();

      const existingPhones = new Set(
        appContacts
          .map((c) => c.phone_number)
          .filter(Boolean)
          .map((p) => normalizePhone(p))
      );

      const toInsert = latestDeviceContacts
        .filter((c) => c.phoneNumber)
        .map((c) => ({
          name: c.name.trim(),
          phone_number: (c.phoneNumber || '').trim(),
          user_id: userId,
        }))
        .filter((c) => c.name && c.phone_number)
        .filter((c) => !existingPhones.has(normalizePhone(c.phone_number)));

      if (toInsert.length === 0) {
        toast.success('Everything is already synced.');
        return;
      }

      const { error } = await supabase.from('contacts').insert(toInsert);
      if (error) throw error;

      toast.success(`Imported ${toInsert.length} contact(s) from your phone.`);
      onAppContactsRefresh();
    } catch (e) {
      console.error('Sync error:', e);
      toast.error('Failed to sync contacts');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-sm font-medium text-muted-foreground">Device Contacts</h3>
          </div>
          <Button
            onClick={handleSyncFromDevice}
            disabled={syncing}
            className="shadow-glow"
            title="Import device contacts into Rama"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Sync
          </Button>
        </div>

        {!isNative ? (
          <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <Smartphone className="w-5 h-5 text-primary mt-0.5" />
            <p className="text-sm text-primary">
              To access and sync device contacts, install the Android app (Capacitor build). PWAs can’t read phone contacts.
            </p>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search device contacts"
                className="pl-9 bg-muted/50 border-muted"
              />
            </div>

            <p className="text-xs text-muted-foreground">
              {hasContactsPermission
                ? `${deviceContacts.length} contact(s) available on device`
                : 'Grant contacts permission to view device contacts.'}
            </p>

            {hasContactsPermission && filteredDeviceContacts.length > 0 && (
              <div className="max-h-64 overflow-auto space-y-2 pr-1">
                {filteredDeviceContacts.slice(0, 50).map((c) => (
                  <div key={c.id} className="glass-card p-3 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{c.name}</p>
                      <p className="text-sm text-muted-foreground truncate">{c.phoneNumber || '—'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {hasContactsPermission && filteredDeviceContacts.length === 0 && (
              <div className="glass-card p-4 text-center text-muted-foreground">
                No device contacts found.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default ContactsSyncPanel;
