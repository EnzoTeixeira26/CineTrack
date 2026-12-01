import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cinetrack.app',
  appName: 'CineTrack',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon',
      iconColor: '#FFD700',
      sound: 'beep.wav',
    },
  },
};

export default config;