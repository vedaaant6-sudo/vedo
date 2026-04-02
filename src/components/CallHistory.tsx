import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Phone, Clock, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface CallRecord {
  id: string;
  contact_name: string;
  phone_number: string;
  called_at: string;
}

interface CallHistoryProps {
  userId: string;
}

export function CallHistory({ userId }: CallHistoryProps) {
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCalls = async () => {
    try {
      const { data, error } = await supabase
        .from('call_history')
        .select('*')
        .eq('user_id', userId)
        .order('called_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      setCalls(data || []);
    } catch (err) {
      console.error('Error fetching call history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalls();
  }, [userId]);

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('call_history').delete().eq('id', id);
      if (error) throw error;
      setCalls((prev) => prev.filter((c) => c.id !== id));
      toast.success('Call record deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleClearAll = async () => {
    try {
      const { error } = await supabase.from('call_history').delete().eq('user_id', userId);
      if (error) throw error;
      setCalls([]);
      toast.success('Call history cleared');
    } catch {
      toast.error('Failed to clear history');
    }
  };

  if (loading) {
    return <p className="text-center text-muted-foreground text-sm">Loading call history…</p>;
  }

  return (
    <div className="space-y-4">
      {calls.length > 0 && (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={handleClearAll} className="text-destructive hover:text-destructive">
            <Trash2 className="w-4 h-4 mr-1" /> Clear All
          </Button>
        </div>
      )}

      {calls.length === 0 ? (
        <div className="glass-card p-6 text-center">
          <Phone className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-muted-foreground">No calls yet</p>
          <p className="text-xs text-muted-foreground/70 mt-1">Voice-initiated calls will appear here</p>
        </div>
      ) : (
        <div className="space-y-2">
          {calls.map((call) => {
            const dt = new Date(call.called_at);
            const timeStr = dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
            const dateStr = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            return (
              <div key={call.id} className="glass-card p-4 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{call.contact_name}</p>
                    <p className="text-sm text-muted-foreground truncate">{call.phone_number}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {dateStr} {timeStr}
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(call.id)} className="text-muted-foreground hover:text-destructive h-8 w-8">
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CallHistory;
