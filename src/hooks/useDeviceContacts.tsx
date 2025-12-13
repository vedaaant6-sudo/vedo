import { useState, useCallback } from 'react';
import { Contacts } from '@capacitor-community/contacts';
import { Capacitor } from '@capacitor/core';

export interface DeviceContact {
  id: string;
  name: string;
  phoneNumber: string | null;
}

export function useDeviceContacts() {
  const [contacts, setContacts] = useState<DeviceContact[]>([]);
  const [hasPermission, setHasPermission] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isNative, setIsNative] = useState(false);

  const checkPlatform = useCallback(() => {
    const native = Capacitor.isNativePlatform();
    setIsNative(native);
    return native;
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) {
      console.log('Not running on native platform');
      return false;
    }

    try {
      const permission = await Contacts.requestPermissions();
      const granted = permission.contacts === 'granted';
      setHasPermission(granted);
      return granted;
    } catch (err) {
      console.error('Error requesting contacts permission:', err);
      return false;
    }
  }, []);

  const fetchContacts = useCallback(async (): Promise<DeviceContact[]> => {
    if (!Capacitor.isNativePlatform()) {
      console.log('Not running on native platform - cannot fetch device contacts');
      return [];
    }

    setLoading(true);
    try {
      const result = await Contacts.getContacts({
        projection: {
          name: true,
          phones: true,
        },
      });

      const deviceContacts: DeviceContact[] = result.contacts
        .filter(c => c.name?.display && c.phones && c.phones.length > 0)
        .map(c => ({
          id: c.contactId || Math.random().toString(),
          name: c.name?.display || 'Unknown',
          phoneNumber: c.phones?.[0]?.number || null,
        }));

      setContacts(deviceContacts);
      return deviceContacts;
    } catch (err) {
      console.error('Error fetching contacts:', err);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const findContactByName = useCallback((name: string): DeviceContact | null => {
    const lowerName = name.toLowerCase();
    return contacts.find(c => 
      c.name.toLowerCase() === lowerName ||
      c.name.toLowerCase().includes(lowerName) ||
      lowerName.includes(c.name.toLowerCase())
    ) || null;
  }, [contacts]);

  return {
    contacts,
    hasPermission,
    loading,
    isNative,
    checkPlatform,
    requestPermission,
    fetchContacts,
    findContactByName,
  };
}
