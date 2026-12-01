import { useEffect, useState } from 'react';
import { Network } from '@capacitor/network';

export const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  useEffect(() => {
    let listenerHandle: any;

    const init = async () => {
      try {
        const status = await Network.getStatus();
        setIsOnline(status.connected);

        listenerHandle = await Network.addListener('networkStatusChange', (s) => {
          setIsOnline(s.connected);
        });
      } catch {
      }
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    init();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      listenerHandle?.remove?.();
    };
  }, []);

  return { isOnline };
};