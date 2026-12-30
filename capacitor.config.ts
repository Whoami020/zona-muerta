import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zonamuerta.mobile',
  appName: 'Zona Muerta',
  webDir: 'dist-itch',
  backgroundColor: '#0c1017',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
