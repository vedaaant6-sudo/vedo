import { MessageSquare, Bell, Clock, Search, Calculator, Sparkles, Brain, BookOpen, Phone } from 'lucide-react';

const commands = [
  {
    icon: Sparkles,
    title: "AI-Powered Answers",
    examples: ["What's the capital of France?", "Explain quantum physics simply", "Who wrote Romeo and Juliet?"],
    highlight: true,
  },
  {
    icon: Brain,
    title: "Smart Conversations",
    examples: ["Tell me a joke", "Give me advice on productivity", "What should I cook for dinner?"],
    highlight: true,
  },
  {
    icon: Phone,
    title: "Voice Calling",
    examples: ["Call Gaurav", "Call mom", "Phone John"],
    highlight: true,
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
    title: "Web Search",
    examples: ["Search for pizza recipes", "Look up Python tutorials"],
  },
  {
    icon: Calculator,
    title: "Calculations",
    examples: ["What's 25 times 4?", "Calculate 150 divided by 3"],
  },
  {
    icon: BookOpen,
    title: "Knowledge & Learning",
    examples: ["How does photosynthesis work?", "What are the planets?", "History of the internet"],
    highlight: true,
  },
];

export function CommandHelp() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {commands.map((command, index) => (
        <div
          key={index}
          className={`glass-card p-4 transition-all duration-300 group ${
            command.highlight 
              ? 'border-primary/40 bg-primary/5 hover:border-primary/60' 
              : 'hover:border-primary/40'
          }`}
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
