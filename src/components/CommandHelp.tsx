import { MessageSquare, Bell, Clock, Search, Sun, Calculator } from 'lucide-react';

const commands = [
  {
    icon: MessageSquare,
    title: "General Questions",
    examples: ["What's the weather like?", "Tell me a joke", "What time is it?"],
  },
  {
    icon: Bell,
    title: "Set Reminders",
    examples: ["Set a reminder for 5pm to call mom", "Remind me to exercise tomorrow at 8am"],
  },
  {
    icon: Clock,
    title: "Time & Date",
    examples: ["What's the date today?", "What time is it?"],
  },
  {
    icon: Search,
    title: "Search",
    examples: ["Search for pizza recipes", "Look up Python tutorials"],
  },
  {
    icon: Calculator,
    title: "Calculations",
    examples: ["What's 25 times 4?", "Calculate 150 divided by 3"],
  },
  {
    icon: Sun,
    title: "Fun Commands",
    examples: ["Tell me something interesting", "Give me a fun fact"],
  },
];

export function CommandHelp() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {commands.map((command, index) => (
        <div
          key={index}
          className="glass-card p-4 hover:border-primary/40 transition-all duration-300 group"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-primary/10 border border-primary/30 group-hover:bg-primary/20 transition-colors">
              <command.icon className="w-4 h-4 text-primary" />
            </div>
            <h3 className="font-display text-sm text-foreground">{command.title}</h3>
          </div>
          <ul className="space-y-1">
            {command.examples.map((example, i) => (
              <li key={i} className="text-xs text-muted-foreground">
                "{example}"
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
