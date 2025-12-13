import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.a26ae54fe3fd4f71942efc6b59538601',
  appName: 'Ruby',
  webDir: 'dist',
  server: {
    url: 'https://a26ae54f-e3fd-4f71-942e-fc6b59538601.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  plugins: {
    Contacts: {
      // Request contacts permission
    }
  }
};

export default config;
