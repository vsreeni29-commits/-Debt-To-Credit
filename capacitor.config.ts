import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.debttocredit.app',
  appName: 'Debt to Credit',
  webDir: 'dist',
  android: {
    backgroundColor: '#EDF2EF',
  },
  plugins: {
    SystemBars: {
      // Dark status-bar icons on the light paper background.
      style: 'LIGHT',
      initialViewportFitValueHint: 'cover',
    },
  },
};

export default config;
