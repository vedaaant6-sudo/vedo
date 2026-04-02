import { CheckCircle2, Circle, ExternalLink, Shield, Smartphone } from 'lucide-react';
import { useState } from 'react';

interface Step {
  id: string;
  title: string;
  description: string;
  command?: string;
}

const BUILD_STEPS: Step[] = [
  { id: 'export', title: 'Export to GitHub', description: 'Click "Export to GitHub" in Lovable to push code to your repository.' },
  { id: 'clone', title: 'Clone & install', description: 'Clone the repo locally and run npm install.', command: 'git clone <your-repo-url> && cd <repo> && npm install' },
  { id: 'add-android', title: 'Add Android platform', description: 'Add the Android native project.', command: 'npx cap add android' },
  { id: 'build', title: 'Build the web app', description: 'Create the production bundle.', command: 'npm run build' },
  { id: 'sync', title: 'Sync Capacitor', description: 'Copy web assets and sync plugins to Android.', command: 'npx cap sync android' },
  { id: 'open', title: 'Open in Android Studio', description: 'Open the native project for building/signing.', command: 'npx cap open android' },
  { id: 'keystore', title: 'Create signing keystore', description: 'Generate a release keystore for signing your APK.', command: 'keytool -genkey -v -keystore release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias my-key' },
  { id: 'apk', title: 'Build signed APK', description: 'In Android Studio: Build → Generate Signed Bundle / APK → APK → select your keystore → Release → Finish.' },
];

const REQUIRED_PERMISSIONS = [
  { name: 'READ_CONTACTS', reason: 'Read phone contacts for voice-initiated calling' },
  { name: 'CALL_PHONE', reason: 'Make phone calls directly from the app' },
  { name: 'INTERNET', reason: 'Connect to backend services' },
];

export function AndroidBuildGuide() {
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setCompleted((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Build checklist */}
      <div className="glass-card p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-primary" />
          <h3 className="font-medium">Android APK Build Checklist</h3>
        </div>

        <div className="space-y-3">
          {BUILD_STEPS.map((step, i) => {
            const done = completed.has(step.id);
            return (
              <button
                key={step.id}
                onClick={() => toggle(step.id)}
                className={`w-full text-left glass-card p-3 flex items-start gap-3 transition-all ${done ? 'opacity-60' : ''}`}
              >
                {done ? (
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className={`font-medium text-sm ${done ? 'line-through' : ''}`}>
                    {i + 1}. {step.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
                  {step.command && (
                    <code className="block mt-1 text-xs bg-muted/60 rounded px-2 py-1 font-mono break-all">
                      {step.command}
                    </code>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground text-center">
          {completed.size}/{BUILD_STEPS.length} steps completed
        </p>
      </div>

      {/* Required permissions */}
      <div className="glass-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          <h3 className="font-medium">Required Android Permissions</h3>
        </div>

        <div className="space-y-2">
          {REQUIRED_PERMISSIONS.map((perm) => (
            <div key={perm.name} className="flex items-start gap-3 p-2 rounded-lg bg-muted/30">
              <code className="text-xs font-mono bg-primary/10 text-primary px-2 py-0.5 rounded shrink-0">{perm.name}</code>
              <p className="text-xs text-muted-foreground">{perm.reason}</p>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          These are automatically added by Capacitor plugins. Verify in{' '}
          <code className="font-mono">android/app/src/main/AndroidManifest.xml</code>.
        </p>
      </div>

      {/* Blog reference */}
      <div className="glass-card p-4 bg-primary/5 border-primary/20">
        <p className="text-sm text-primary flex items-center gap-2">
          <ExternalLink className="w-4 h-4 shrink-0" />
          <a
            href="https://capacitorjs.com/docs/android"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Capacitor Android docs →
          </a>
        </p>
      </div>
    </div>
  );
}

export default AndroidBuildGuide;
