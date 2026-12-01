import { IonIcon } from '@ionic/react';
import { cloudOfflineOutline } from 'ionicons/icons';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import './ComponentsCSS/OfflineBanner.css';

export default function OfflineBanner() {
  const { isOnline } = useNetworkStatus();
  if (isOnline) return null;

  return (
    <div className="offline-banner">
      <IonIcon icon={cloudOfflineOutline} />
      <span>Você está offline — mostrando dados salvos</span>
    </div>
  );
}