import { cn } from '@/lib/utils';

interface TranscriptDisplayProps {
  transcript: string;
  response: string;
  isListening: boolean;
}

export function TranscriptDisplay({ transcript, response, isListening }: TranscriptDisplayProps) {
  return (
    <div className="w-full max-w-md space-y-4">
      {/* User transcript */}
      {(transcript || isListening) && (
        <div className="glass-card p-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <p className="text-xs text-muted-foreground mb-1 font-display">YOU SAID</p>
          <p className={cn(
            "text-foreground",
            !transcript && "text-muted-foreground italic"
          )}>
            {transcript || "Listening..."}
          </p>
        </div>
      )}

      {/* Assistant response */}
      {response && (
        <div className="glass-card p-4 border-primary/30 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <p className="text-xs text-primary mb-1 font-display">RUBY</p>
          <p className="text-foreground">{response}</p>
        </div>
      )}
    </div>
  );
}
