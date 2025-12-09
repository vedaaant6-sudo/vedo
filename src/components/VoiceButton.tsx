import { Mic, MicOff, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VoiceButtonProps {
  isListening: boolean;
  isSpeaking: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export function VoiceButton({ isListening, isSpeaking, onClick, disabled }: VoiceButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || isSpeaking}
      className={cn(
        "relative w-20 h-20 rounded-full transition-all duration-300",
        "flex items-center justify-center",
        "border-2 backdrop-blur-sm",
        isListening 
          ? "border-primary bg-primary/20 shadow-glow-lg animate-pulse-glow" 
          : "border-primary/50 bg-muted/50 hover:border-primary hover:shadow-glow",
        isSpeaking && "border-secondary bg-secondary/20 shadow-glow-purple",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      {/* Ripple effect when listening */}
      {isListening && (
        <>
          <span className="absolute inset-0 rounded-full border-2 border-primary animate-pulse-ring" />
          <span className="absolute inset-0 rounded-full border-2 border-primary animate-pulse-ring" style={{ animationDelay: '0.5s' }} />
        </>
      )}
      
      {isSpeaking ? (
        <Volume2 className="w-8 h-8 text-secondary" />
      ) : isListening ? (
        <Mic className="w-8 h-8 text-primary" />
      ) : (
        <MicOff className="w-8 h-8 text-muted-foreground" />
      )}
    </button>
  );
}
