import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mara.terminal',
  appName: 'Mara',
  webDir: '../web/dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
