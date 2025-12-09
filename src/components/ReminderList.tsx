import { Bell, Trash2, Check } from 'lucide-react';
import { Reminder } from '@/lib/firebase';
import { cn } from '@/lib/utils';

interface ReminderListProps {
  reminders: Reminder[];
  onDelete: (id: string) => void;
}

export function ReminderList({ reminders, onDelete }: ReminderListProps) {
  const sortedReminders = [...reminders].sort((a, b) => {
    const dateA = new Date(`${a.date} ${a.time}`);
    const dateB = new Date(`${b.date} ${b.time}`);
    return dateA.getTime() - dateB.getTime();
  });

  const formatDate = (date: string) => {
    const d = new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (d.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (d.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    } else {
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    }
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const h = parseInt(hours);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const isPast = (date: string, time: string) => {
    const reminderDate = new Date(`${date} ${time}`);
    return reminderDate < new Date();
  };

  if (reminders.length === 0) {
    return (
      <div className="glass-card p-8 text-center">
        <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
        <p className="text-muted-foreground">No reminders yet</p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Say "Set a reminder for..." to create one
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sortedReminders.map((reminder) => (
        <div
          key={reminder.id}
          className={cn(
            "glass-card p-4 flex items-center gap-4 group transition-all duration-300",
            "hover:border-primary/40",
            isPast(reminder.date, reminder.time) && "opacity-60"
          )}
        >
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center",
            "bg-primary/10 border border-primary/30"
          )}>
            {isPast(reminder.date, reminder.time) ? (
              <Check className="w-5 h-5 text-primary" />
            ) : (
              <Bell className="w-5 h-5 text-primary" />
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <p className="text-foreground font-medium truncate">{reminder.title}</p>
            <p className="text-sm text-muted-foreground">
              {formatDate(reminder.date)} at {formatTime(reminder.time)}
            </p>
          </div>

          <button
            onClick={() => reminder.id && onDelete(reminder.id)}
            className={cn(
              "p-2 rounded-lg transition-all duration-200",
              "text-muted-foreground hover:text-destructive",
              "hover:bg-destructive/10",
              "opacity-0 group-hover:opacity-100"
            )}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
