import { useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Merge, Pencil } from 'lucide-react';
import { toast } from 'sonner';

interface Contact {
  id: string;
  name: string;
  phone_number: string;
}

interface Props {
  contacts: Contact[];
  onRefresh: () => void;
}

function normalizePhone(p: string) {
  return p.replace(/[\s\-().+]/g, '').slice(-10);
}

export function ContactDuplicates({ contacts, onRefresh }: Props) {
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [merging, setMerging] = useState(false);

  // Group contacts by normalized phone number
  const duplicateGroups = useMemo(() => {
    const map = new Map<string, Contact[]>();
    for (const c of contacts) {
      const key = normalizePhone(c.phone_number);
      if (!key) continue;
      const arr = map.get(key) || [];
      arr.push(c);
      map.set(key, arr);
    }
    return Array.from(map.values()).filter((g) => g.length > 1);
  }, [contacts]);

  const handleMerge = async (group: Contact[]) => {
    if (group.length < 2) return;
    setMerging(true);
    try {
      // Keep the first one, delete the rest
      const keep = group[0];
      const deleteIds = group.slice(1).map((c) => c.id);
      const { error } = await supabase.from('contacts').delete().in('id', deleteIds);
      if (error) throw error;
      toast.success(`Merged duplicates — kept "${keep.name}"`);
      onRefresh();
    } catch {
      toast.error('Failed to merge');
    } finally {
      setMerging(false);
    }
  };

  const handleRename = async (id: string) => {
    if (!renameValue.trim()) return;
    try {
      const { error } = await supabase.from('contacts').update({ name: renameValue.trim() }).eq('id', id);
      if (error) throw error;
      toast.success('Contact renamed');
      setRenameId(null);
      setRenameValue('');
      onRefresh();
    } catch {
      toast.error('Failed to rename');
    }
  };

  if (duplicateGroups.length === 0) {
    return (
      <div className="glass-card p-4 text-center text-muted-foreground text-sm">
        ✅ No duplicate contacts found.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-amber-400">
        <AlertTriangle className="w-4 h-4" />
        <span>{duplicateGroups.length} duplicate group(s) found</span>
      </div>

      {duplicateGroups.map((group, gi) => (
        <div key={gi} className="glass-card p-4 space-y-3">
          <p className="text-xs text-muted-foreground">
            Phone: <span className="font-mono">{group[0].phone_number}</span>
          </p>

          {group.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/30">
              {renameId === c.id ? (
                <div className="flex items-center gap-2 flex-1">
                  <Input
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    className="h-8 text-sm bg-muted/50"
                    placeholder="New name"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && handleRename(c.id)}
                  />
                  <Button size="sm" variant="ghost" onClick={() => handleRename(c.id)}>Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setRenameId(null)}>Cancel</Button>
                </div>
              ) : (
                <>
                  <span className="font-medium text-sm truncate">{c.name}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => { setRenameId(c.id); setRenameValue(c.name); }}
                  >
                    <Pencil className="w-3 h-3" />
                  </Button>
                </>
              )}
            </div>
          ))}

          <Button
            size="sm"
            variant="secondary"
            disabled={merging}
            onClick={() => handleMerge(group)}
            className="w-full"
          >
            <Merge className="w-4 h-4 mr-2" /> Merge (keep "{group[0].name}")
          </Button>
        </div>
      ))}
    </div>
  );
}

export default ContactDuplicates;
