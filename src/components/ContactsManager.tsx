import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Phone, Plus, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';

interface Contact {
  id: string;
  name: string;
  phone_number: string;
}

interface ContactsManagerProps {
  contacts: Contact[];
  onContactsChange: () => void;
  userId: string;
}

export function ContactsManager({ contacts, onContactsChange, userId }: ContactsManagerProps) {
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAddContact = async () => {
    if (!newName.trim() || !newPhone.trim()) {
      toast.error('Please enter both name and phone number');
      return;
    }

    setIsAdding(true);
    try {
      const { error } = await supabase.from('contacts').insert({
        user_id: userId,
        name: newName.trim(),
        phone_number: newPhone.trim(),
      });

      if (error) throw error;

      setNewName('');
      setNewPhone('');
      onContactsChange();
      toast.success(`Added ${newName} to contacts`);
    } catch (err) {
      console.error('Error adding contact:', err);
      toast.error('Failed to add contact');
    } finally {
      setIsAdding(false);
    }
  };

  const handleDeleteContact = async (id: string, name: string) => {
    try {
      const { error } = await supabase.from('contacts').delete().eq('id', id);
      if (error) throw error;
      onContactsChange();
      toast.success(`Deleted ${name}`);
    } catch (err) {
      console.error('Error deleting contact:', err);
      toast.error('Failed to delete contact');
    }
  };

  return (
    <div className="space-y-6">
      {/* Add new contact form */}
      <div className="glass-card p-4 space-y-4">
        <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add New Contact
        </h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Name (e.g., Gaurav)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="bg-muted/50 border-muted"
            />
          </div>
          <div className="flex-1">
            <Input
              placeholder="Phone (+91XXXXXXXXXX)"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="bg-muted/50 border-muted"
            />
          </div>
          <Button 
            onClick={handleAddContact} 
            disabled={isAdding}
            className="shadow-glow"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Use international format with country code (e.g., +919876543210)
        </p>
      </div>

      {/* Contacts list */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-muted-foreground">
          Your Contacts ({contacts.length})
        </h3>
        
        {contacts.length === 0 ? (
          <div className="glass-card p-6 text-center">
            <User className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-muted-foreground">No contacts yet</p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              Add contacts to call them by voice command
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="glass-card p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center">
                    <span className="text-primary font-medium">
                      {contact.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{contact.name}</p>
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {contact.phone_number}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteContact(contact.id, contact.name)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass-card p-4 bg-primary/5 border-primary/20">
        <p className="text-sm text-primary">
          <strong>Voice Command:</strong> Say "Hey Rama, call [name]" to call a contact
        </p>
      </div>
    </div>
  );
}

export default ContactsManager;
