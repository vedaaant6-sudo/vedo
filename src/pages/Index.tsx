import { useState, useEffect, useRef, lazy, Suspense, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { useDeviceContacts } from '@/hooks/useDeviceContacts';
import { processCommand } from '@/lib/commandProcessor';
import { Reminder } from '@/lib/firebase';
import { supabase } from '@/integrations/supabase/client';
import { LogOut, Bell, HelpCircle, Mic, Power, Loader2, Phone, Users, UserPlus, Download, History, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { ContactsManager } from '@/components/ContactsManager';
import { ContactsSyncPanel } from '@/components/ContactsSyncPanel';
import { ContactDuplicates } from '@/components/ContactDuplicates';
import { CallHistory } from '@/components/CallHistory';
import { AndroidBuildGuide } from '@/components/AndroidBuildGuide';
import { triggerInstallPrompt, isIOSDevice, isStandaloneMode } from '@/components/PWAInstallPrompt';

// Lazy load heavy components
const ParticleBackground = lazy(() => import('@/components/ParticleBackground').then(m => ({ default: m.ParticleBackground })));
const AssistantOrb = lazy(() => import('@/components/AssistantOrb').then(m => ({ default: m.AssistantOrb })));
const VoiceButton = lazy(() => import('@/components/VoiceButton').then(m => ({ default: m.VoiceButton })));
const TranscriptDisplay = lazy(() => import('@/components/TranscriptDisplay').then(m => ({ default: m.TranscriptDisplay })));
const ReminderList = lazy(() => import('@/components/ReminderList').then(m => ({ default: m.ReminderList })));
const CommandHelp = lazy(() => import('@/components/CommandHelp').then(m => ({ default: m.CommandHelp })));

type Tab = 'assistant' | 'reminders' | 'contacts' | 'history' | 'build' | 'help';

interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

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
  const { 
    contacts: deviceContacts, 
    hasPermission: hasContactsPermission,
    isNative,
    requestPermission: requestContactsPermission,
    fetchContacts: fetchDeviceContacts,
    findContactByName,
    checkPlatform,
  } = useDeviceContacts();

  const [response, setResponse] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('assistant');
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isWakeWordActive, setIsWakeWordActive] = useState(false);
  const [contactsRequested, setContactsRequested] = useState(false);
  const [appContacts, setAppContacts] = useState<{ id: string; name: string; phone_number: string }[]>([]);
  const [disambiguationChoices, setDisambiguationChoices] = useState<{ name: string; phone_number: string }[]>([]);
  const conversationHistory = useRef<ConversationMessage[]>([]);

  // Auth redirect
  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Check if running on native platform and request contacts permission
  useEffect(() => {
    const initContacts = async () => {
      const native = checkPlatform();
      if (native && !contactsRequested) {
        setContactsRequested(true);
        const granted = await requestContactsPermission();
        if (granted) {
          await fetchDeviceContacts();
          toast.success('Contacts access granted!');
        }
      }
    };
    initContacts();
  }, [checkPlatform, requestContactsPermission, fetchDeviceContacts, contactsRequested]);

  // Subscribe to reminders
  useEffect(() => {
    if (user) {
      import('@/lib/firebase').then((module) => {
        const unsubscribe = module.subscribeToReminders(user.uid, setReminders);
        return () => unsubscribe();
      });
    }
  }, [user]);

  // Fetch app contacts
  const fetchAppContacts = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('contacts')
        .select('*')
        .eq('user_id', user.uid)
        .order('name');
      if (error) throw error;
      setAppContacts(data || []);
    } catch (err) {
      console.error('Error fetching contacts:', err);
    }
  };

  useEffect(() => {
    fetchAppContacts();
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

  const askAI = async (message: string): Promise<string> => {
    try {
      const { data, error } = await supabase.functions.invoke('ruby-ai', {
        body: { 
          message, 
          conversationHistory: conversationHistory.current 
        },
      });

      if (error) throw error;
      
      if (data?.error) {
        throw new Error(data.error);
      }

      return data?.response || "I'm not sure how to respond to that.";
    } catch (err) {
      console.error('AI error:', err);
      if (err instanceof Error && err.message.includes('rate limit')) {
        return "I'm getting a lot of questions right now. Please try again in a moment.";
      }
      return "I'm having trouble thinking right now. Please try again.";
    }
  };

  // Log call to backend
  const logCall = async (contactName: string, phoneNumber: string) => {
    if (!user) return;
    try {
      await supabase.from('call_history').insert({
        user_id: user.uid,
        contact_name: contactName,
        phone_number: phoneNumber,
      });
    } catch (err) {
      console.error('Failed to log call:', err);
    }
  };

  // Find all matching contacts (partial match)
  const findAllMatchingContacts = (name: string): { name: string; phone_number: string }[] => {
    const q = name.trim().toLowerCase();
    const matches: { name: string; phone_number: string }[] = [];
    const seen = new Set<string>();

    for (const c of appContacts) {
      if (
        c.name.toLowerCase() === q ||
        c.name.toLowerCase().includes(q) ||
        q.includes(c.name.toLowerCase())
      ) {
        const key = c.phone_number;
        if (!seen.has(key)) {
          seen.add(key);
          matches.push({ name: c.name, phone_number: c.phone_number });
        }
      }
    }

    return matches;
  };

  // Handle disambiguation choice
  const handleDisambiguationChoice = (choice: { name: string; phone_number: string }) => {
    setDisambiguationChoices([]);
    setResponse(`Calling ${choice.name}...`);
    speak(`Calling ${choice.name}`);
    logCall(choice.name, choice.phone_number);
    window.location.href = `tel:${choice.phone_number}`;
  };

  const handleCommand = async (command: string) => {
    if (!command.trim() || !user) return;

    setIsProcessing(true);
    setDisambiguationChoices([]);
    
    try {
      const result = processCommand(command);
      
      // Add user message to conversation history
      conversationHistory.current.push({ role: 'user', content: command });

      // If command requires AI, call the edge function
      if (result.requiresAI) {
        const aiResponse = await askAI(command);
        setResponse(aiResponse);
        speak(aiResponse);
        
        conversationHistory.current.push({ role: 'assistant', content: aiResponse });
        
        if (conversationHistory.current.length > 20) {
          conversationHistory.current = conversationHistory.current.slice(-20);
        }
      } else {
        setResponse(result.text);
        speak(result.text);
        
        conversationHistory.current.push({ role: 'assistant', content: result.text });
      }

      if (result.type === 'reminder' && result.reminderData) {
        const { addReminder } = await import('@/lib/firebase');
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

      // Handle call command with disambiguation
      if (result.type === 'call' && result.callData) {
        const contactName = result.callData.contactName;

        // Find all matching contacts (partial match)
        const matches = findAllMatchingContacts(contactName);

        if (matches.length === 1) {
          // Exact single match — call immediately
          setResponse(`Calling ${matches[0].name}...`);
          speak(`Calling ${matches[0].name}`);
          logCall(matches[0].name, matches[0].phone_number);
          window.location.href = `tel:${matches[0].phone_number}`;
          return;
        }

        if (matches.length > 1) {
          // Multiple matches — show disambiguation
          const names = matches.map((m) => m.name).join(', ');
          const msg = `I found ${matches.length} contacts matching "${contactName}": ${names}. Please tap the one you want to call.`;
          setResponse(msg);
          speak(`I found ${matches.length} matches. Please choose one.`);
          setDisambiguationChoices(matches);
          return;
        }

        // No app contact match — try device contacts on native
        if (!isNative) {
          const webMsg = `I couldn't find ${contactName} in your saved contacts. Please add it in the Contacts tab first.`;
          setResponse(webMsg);
          speak(webMsg);
          return;
        }

        if (!hasContactsPermission) {
          const permissionGranted = await requestContactsPermission();
          if (permissionGranted) {
            await fetchDeviceContacts();
          } else {
            const noPermissionMsg =
              'I need permission to access your contacts. Please allow contacts access in your device settings.';
            setResponse(noPermissionMsg);
            speak(noPermissionMsg);
            return;
          }
        }

        const deviceContact = findContactByName(contactName);

        if (deviceContact?.phoneNumber) {
          setResponse(`Calling ${deviceContact.name}...`);
          speak(`Calling ${deviceContact.name}`);
          logCall(deviceContact.name, deviceContact.phoneNumber);
          window.location.href = `tel:${deviceContact.phoneNumber}`;
          return;
        }

        const notFoundMsg = `I couldn't find ${contactName} in your saved contacts.`;
        setResponse(notFoundMsg);
        speak(notFoundMsg);
      }
    } catch (err) {
      console.error('Error processing command:', err);
      const errorMsg = "I'm sorry, I encountered an error. Please try again.";
      setResponse(errorMsg);
      speak(errorMsg);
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
      setDisambiguationChoices([]);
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
      toast.success('Say "Hey Rama" to wake me up!');
    }
  };

  const handleDeleteReminder = async (reminderId: string) => {
    if (!user) return;
    try {
      const { deleteReminder } = await import('@/lib/firebase');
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
      <Suspense fallback={null}>
        <ParticleBackground />
      </Suspense>
      
      {/* Background orbs */}
      <div className="absolute top-1/3 left-1/4 w-[600px] h-[600px] bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/4 w-[600px] h-[600px] bg-secondary/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between p-4 md:p-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <img src="/pwa-192x192.png" alt="app6 logo" className="w-10 h-10 rounded-lg" />
            <h1 className="font-display text-2xl gradient-text glow-text">APP6</h1>
            {isWakeWordActive && (
              <span className="px-2 py-1 text-xs bg-primary/20 text-primary rounded-full border border-primary/30">
                Wake word active
              </span>
            )}
          </div>
          <p className="text-lg md:text-xl font-semibold text-foreground/80">(321,8219 by vedant varma)</p>
        </div>
        
        <div className="flex items-center gap-2">
          {!isStandaloneMode() && (
            <button
              onClick={async () => {
                if (isIOSDevice()) {
                  toast.info('Tap the share button, then "Add to Home Screen"');
                } else {
                  const installed = await triggerInstallPrompt();
                  if (!installed) {
                    toast.info('Use your browser menu to install the app');
                  }
                }
              }}
              className="p-2 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 transition-all border border-primary/30"
              title="Install app"
            >
              <Download className="w-5 h-5" />
            </button>
          )}
          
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
      <nav className="relative z-10 flex justify-center gap-1.5 px-4 mb-6 flex-wrap">
        {[
          { id: 'assistant' as Tab, icon: Mic, label: 'Assistant' },
          { id: 'reminders' as Tab, icon: Bell, label: 'Reminders' },
          { id: 'contacts' as Tab, icon: UserPlus, label: 'Contacts' },
          { id: 'history' as Tab, icon: History, label: 'Call Log' },
          { id: 'build' as Tab, icon: Wrench, label: 'Build' },
          { id: 'help' as Tab, icon: HelpCircle, label: 'Commands' },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-sm transition-all ${
              activeTab === id
                ? 'bg-primary text-primary-foreground shadow-glow'
                : 'bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="relative z-10 container max-w-4xl mx-auto px-4 pb-8">
        <Suspense fallback={<div className="flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>}>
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

              {!isNative && (
                <div className="glass-card p-4 text-center text-muted-foreground text-sm">
                  <Users className="w-5 h-5 inline mr-2" />
                  Install app6 as a mobile app to access your phone contacts for voice calling.
                </div>
              )}

              {isNative && hasContactsPermission && deviceContacts.length > 0 && (
                <div className="glass-card p-2 px-4 text-center text-muted-foreground text-sm">
                  <Phone className="w-4 h-4 inline mr-2" />
                  {deviceContacts.length} contacts available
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
                 isWakeWordActive ? 'Say "Hey Rama" or tap to speak' : 
                 'Tap the microphone to speak'}
              </p>

              <TranscriptDisplay 
                transcript={transcript} 
                response={response}
                isListening={isListening}
              />

              {/* Disambiguation UI */}
              {disambiguationChoices.length > 0 && (
                <div className="w-full max-w-md space-y-2">
                  <p className="text-sm text-muted-foreground text-center">Choose a contact to call:</p>
                  {disambiguationChoices.map((choice, i) => (
                    <button
                      key={i}
                      onClick={() => handleDisambiguationChoice(choice)}
                      className="w-full glass-card p-4 flex items-center gap-3 hover:bg-primary/10 transition-all"
                    >
                      <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4 text-primary" />
                      </div>
                      <div className="text-left min-w-0">
                        <p className="font-medium truncate">{choice.name}</p>
                        <p className="text-sm text-muted-foreground truncate">{choice.phone_number}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reminders' && (
            <div className="max-w-md mx-auto">
              <h2 className="font-display text-xl text-center mb-6 gradient-text">Your Reminders</h2>
              <ReminderList reminders={reminders} onDelete={handleDeleteReminder} />
            </div>
          )}

          {activeTab === 'contacts' && user && (
            <div className="max-w-md mx-auto space-y-6">
              <h2 className="font-display text-xl text-center gradient-text">Contacts</h2>

              <ContactsSyncPanel
                isNative={isNative}
                hasContactsPermission={hasContactsPermission}
                requestContactsPermission={requestContactsPermission}
                fetchDeviceContacts={fetchDeviceContacts}
                deviceContacts={deviceContacts}
                appContacts={appContacts}
                userId={user.uid}
                onAppContactsRefresh={fetchAppContacts}
              />

              {/* Duplicate detection */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Duplicate Detection</h3>
                <ContactDuplicates contacts={appContacts} onRefresh={fetchAppContacts} />
              </div>

              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-3">App Contacts</h3>
                <ContactsManager
                  contacts={appContacts}
                  onContactsChange={fetchAppContacts}
                  userId={user.uid}
                />
              </div>
            </div>
          )}

          {activeTab === 'history' && user && (
            <div className="max-w-md mx-auto">
              <h2 className="font-display text-xl text-center mb-6 gradient-text">Call History</h2>
              <CallHistory userId={user.uid} />
            </div>
          )}

          {activeTab === 'build' && (
            <div className="max-w-md mx-auto">
              <h2 className="font-display text-xl text-center mb-6 gradient-text">Android Build Guide</h2>
              <AndroidBuildGuide />
            </div>
          )}

          {activeTab === 'help' && (
            <div>
              <h2 className="font-display text-xl text-center mb-6 gradient-text">Voice Commands</h2>
              <CommandHelp />
            </div>
          )}
        </Suspense>
      </main>
    </div>
  );
}
