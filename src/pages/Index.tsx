import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { ParticleBackground } from '@/components/ParticleBackground';
import { AssistantOrb } from '@/components/AssistantOrb';
import { VoiceButton } from '@/components/VoiceButton';
import { TranscriptDisplay } from '@/components/TranscriptDisplay';
import { ReminderList } from '@/components/ReminderList';
import { CommandHelp } from '@/components/CommandHelp';
import { processCommand } from '@/lib/commandProcessor';
import { Reminder, addReminder, deleteReminder, subscribeToReminders } from '@/lib/firebase';
import { LogOut, Bell, HelpCircle, Mic, Power, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

type Tab = 'assistant' | 'reminders' | 'help';

export default function Index() {
  const { user, loading, logOut } = useAuth();
  const navigate = useNavigate();
  
  const {
    isListening,
    transcript,
    isSupported,
    isWakeWordDetected,
    startListening,
    stopListening,
    startWakeWordDetection,
    stopWakeWordDetection,
    resetWakeWord,
    setTranscript,
  } = useSpeechRecognition();

  const { speak, isSpeaking, stop: stopSpeaking } = useSpeechSynthesis();

  const [response, setResponse] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('assistant');
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isWakeWordActive, setIsWakeWordActive] = useState(false);

  // Auth redirect
  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Subscribe to reminders
  useEffect(() => {
    if (user) {
      import('@/lib/firebase').then((module) => {
        const unsubscribe = module.subscribeToReminders(user.uid, setReminders);
        return () => unsubscribe();
      });
    }
  }, [user]);

  // Process voice command when transcript is final
  useEffect(() => {
    if (transcript && !isListening && !isProcessing) {
      handleCommand(transcript);
    }
  }, [transcript, isListening]);

  // Handle wake word detection
  useEffect(() => {
    if (isWakeWordDetected) {
      setResponse('');
      speak("Yes, how can I help you?");
      resetWakeWord();
    }
  }, [isWakeWordDetected]);

  const handleCommand = async (command: string) => {
    if (!command.trim() || !user) return;

    setIsProcessing(true);
    
    try {
      const result = processCommand(command);
      setResponse(result.text);
      speak(result.text);

      if (result.type === 'reminder' && result.reminderData) {
        await addReminder(user.uid, {
          ...result.reminderData,
          completed: false,
          createdAt: Date.now(),
        });
        toast.success('Reminder set!');
      }

      if (result.type === 'action' && result.action) {
        window.open(result.action, '_blank');
      }
    } catch (err) {
      console.error('Error processing command:', err);
      setResponse("I'm sorry, I encountered an error. Please try again.");
      speak("I'm sorry, I encountered an error. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVoiceButtonClick = () => {
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    
    if (isListening) {
      stopListening();
    } else {
      setResponse('');
      setTranscript('');
      startListening();
    }
  };

  const toggleWakeWord = () => {
    if (isWakeWordActive) {
      stopWakeWordDetection();
      setIsWakeWordActive(false);
      toast.info('Wake word detection disabled');
    } else {
      startWakeWordDetection();
      setIsWakeWordActive(true);
      toast.success('Say "Hey Ruby" to wake me up!');
    }
  };

  const handleDeleteReminder = async (reminderId: string) => {
    if (!user) return;
    try {
      await deleteReminder(user.uid, reminderId);
      toast.success('Reminder deleted');
    } catch (err) {
      toast.error('Failed to delete reminder');
    }
  };

  const handleLogout = async () => {
    try {
      await logOut();
      navigate('/auth');
    } catch (err) {
      toast.error('Failed to log out');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen relative overflow-hidden">
      <ParticleBackground />
      
      {/* Background orbs */}
      <div className="absolute top-1/3 left-1/4 w-[600px] h-[600px] bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/4 w-[600px] h-[600px] bg-secondary/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between p-4 md:p-6">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl gradient-text glow-text">RUBY</h1>
          {isWakeWordActive && (
            <span className="px-2 py-1 text-xs bg-primary/20 text-primary rounded-full border border-primary/30">
              Wake word active
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={toggleWakeWord}
            className={`p-2 rounded-lg transition-all ${
              isWakeWordActive 
                ? 'bg-primary/20 text-primary border border-primary/30' 
                : 'bg-muted/50 text-muted-foreground hover:text-foreground'
            }`}
            title={isWakeWordActive ? 'Disable wake word' : 'Enable wake word'}
          >
            <Power className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center">
              <span className="text-primary font-medium text-sm">
                {user.email?.charAt(0).toUpperCase()}
              </span>
            </div>
            <span className="text-sm text-muted-foreground hidden md:block">
              {user.email}
            </span>
          </div>
          
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg bg-muted/50 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
            title="Sign out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="relative z-10 flex justify-center gap-2 px-4 mb-6">
        {[
          { id: 'assistant' as Tab, icon: Mic, label: 'Assistant' },
          { id: 'reminders' as Tab, icon: Bell, label: 'Reminders' },
          { id: 'help' as Tab, icon: HelpCircle, label: 'Commands' },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
              activeTab === id
                ? 'bg-primary text-primary-foreground shadow-glow'
                : 'bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden md:inline">{label}</span>
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="relative z-10 container max-w-4xl mx-auto px-4 pb-8">
        {activeTab === 'assistant' && (
          <div className="flex flex-col items-center gap-8">
            <AssistantOrb 
              isListening={isListening} 
              isSpeaking={isSpeaking} 
              isProcessing={isProcessing}
            />

            {!isSupported && (
              <div className="glass-card p-4 text-center text-destructive">
                Speech recognition is not supported in your browser. Please use Chrome or Edge.
              </div>
            )}

            <VoiceButton
              isListening={isListening}
              isSpeaking={isSpeaking}
              onClick={handleVoiceButtonClick}
              disabled={!isSupported}
            />

            <p className="text-muted-foreground text-sm">
              {isListening ? 'Listening... Speak now' : 
               isWakeWordActive ? 'Say "Hey Ruby" or tap to speak' : 
               'Tap the microphone to speak'}
            </p>

            <TranscriptDisplay 
              transcript={transcript} 
              response={response}
              isListening={isListening}
            />
          </div>
        )}

        {activeTab === 'reminders' && (
          <div className="max-w-md mx-auto">
            <h2 className="font-display text-xl text-center mb-6 gradient-text">Your Reminders</h2>
            <ReminderList reminders={reminders} onDelete={handleDeleteReminder} />
          </div>
        )}

        {activeTab === 'help' && (
          <div>
            <h2 className="font-display text-xl text-center mb-6 gradient-text">Voice Commands</h2>
            <CommandHelp />
          </div>
        )}
      </main>
    </div>
  );
}
