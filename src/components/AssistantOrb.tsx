import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface AssistantOrbProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
}

export function AssistantOrb({ isListening, isSpeaking, isProcessing }: AssistantOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width = 300;
    const height = canvas.height = 300;
    const centerX = width / 2;
    const centerY = height / 2;

    let animationId: number;
    let time = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      time += 0.02;

      // Outer glow - Red theme
      const glowGradient = ctx.createRadialGradient(centerX, centerY, 50, centerX, centerY, 150);
      glowGradient.addColorStop(0, 'rgba(239, 68, 68, 0.3)');
      glowGradient.addColorStop(0.5, 'rgba(185, 28, 28, 0.1)');
      glowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, 150, 0, Math.PI * 2);
      ctx.fillStyle = glowGradient;
      ctx.fill();

      // Pulsing rings
      const ringCount = 3;
      for (let i = 0; i < ringCount; i++) {
        const progress = (time * 0.5 + i / ringCount) % 1;
        const radius = 60 + progress * 60;
        const alpha = 1 - progress;
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * (isListening ? 0.8 : 0.3)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Main orb - Red theme
      const orbRadius = 60 + (isListening ? Math.sin(time * 5) * 5 : Math.sin(time) * 2);
      const orbGradient = ctx.createRadialGradient(centerX - 20, centerY - 20, 0, centerX, centerY, orbRadius);
      orbGradient.addColorStop(0, 'rgba(239, 68, 68, 0.9)');
      orbGradient.addColorStop(0.5, 'rgba(185, 28, 28, 0.7)');
      orbGradient.addColorStop(1, 'rgba(127, 29, 29, 0.3)');

      ctx.beginPath();
      ctx.arc(centerX, centerY, orbRadius, 0, Math.PI * 2);
      ctx.fillStyle = orbGradient;
      ctx.fill();

      // Inner glow
      const innerGlow = ctx.createRadialGradient(centerX - 15, centerY - 15, 0, centerX, centerY, 40);
      innerGlow.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
      innerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, 40, 0, Math.PI * 2);
      ctx.fillStyle = innerGlow;
      ctx.fill();

      // Sound waves when speaking
      if (isSpeaking) {
        const waveCount = 5;
        for (let i = 0; i < waveCount; i++) {
          const waveProgress = (time * 2 + i / waveCount) % 1;
          const waveRadius = 70 + waveProgress * 50;
          const waveAlpha = (1 - waveProgress) * 0.5;
          
          ctx.beginPath();
          ctx.arc(centerX, centerY, waveRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(185, 28, 28, ${waveAlpha})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }

      // Processing dots
      if (isProcessing) {
        const dotCount = 8;
        for (let i = 0; i < dotCount; i++) {
          const angle = (i / dotCount) * Math.PI * 2 + time * 2;
          const dotRadius = 80;
          const x = centerX + Math.cos(angle) * dotRadius;
          const y = centerY + Math.sin(angle) * dotRadius;
          const dotSize = 4 + Math.sin(time * 5 + i) * 2;
          
          ctx.beginPath();
          ctx.arc(x, y, dotSize, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.8)';
          ctx.fill();
        }
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [isListening, isSpeaking, isProcessing]);

  return (
    <div className="relative flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={300}
        height={300}
        className={cn(
          "transition-transform duration-300",
          isListening && "scale-110"
        )}
      />
      
      {/* Status indicator */}
      <div className="absolute bottom-0 flex items-center gap-2 text-sm font-medium">
        <div 
          className={cn(
            "w-2 h-2 rounded-full transition-colors duration-300",
            isListening ? "bg-primary animate-pulse" : 
            isSpeaking ? "bg-secondary animate-pulse" : 
            isProcessing ? "bg-yellow-500 animate-pulse" : 
            "bg-muted-foreground"
          )} 
        />
        <span className="text-muted-foreground">
          {isListening ? "Listening..." : 
           isSpeaking ? "Speaking..." : 
           isProcessing ? "Processing..." : 
           "Ready"}
        </span>
      </div>
    </div>
  );
}
