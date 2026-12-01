import { useEffect, useState } from 'react';
import { IonButton, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList,IonPage,IonToast,IonToggle,useIonRouter, } from '@ionic/react';
import { bookmarkOutline, listOutline, logOutOutline, notificationsOutline, starOutline, } from 'ionicons/icons';
import { LocalNotifications } from '@capacitor/local-notifications';
import { useAuth } from '../contexts/AuthContext';
import { avaliacoesService } from '../services/avaliacoes';
import { historicosService } from '../services/historicos';
import { listasService } from '../services/listas';
import './PagesCSS/Perfil.css';

export default function Perfil() {
  const { user, logout } = useAuth();
  const router = useIonRouter();
  const [stats, setStats] = useState({ avaliacoes: 0, historicos: 0, listas: 0 });
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    LocalNotifications.checkPermissions()
      .then(({ display }) => setNotifEnabled(display === 'granted'))
      .catch(() => {});
  }, []);

  const toggleNotifications = async (enable: boolean) => {
    if (enable) {
      try {
        const { display } = await LocalNotifications.requestPermissions();
        setNotifEnabled(display === 'granted');
        if (display !== 'granted') {
          setErro('Permissão de notificação negada.');
        }
      } catch {
        setErro('Não foi possível ativar as notificações.');
      }
    } else {
      setErro('Desative as notificações nas configurações do sistema.');
    }
  };

  useEffect(() => {
    if (!user) return;
    Promise.all([
      avaliacoesService.listarPorUsuario(user.id),
      historicosService.listarPorUsuario(user.id),
      listasService.listarPorUsuario(user.id),
    ])
      .then(([av, hi, li]) =>
        setStats({ avaliacoes: av.length, historicos: hi.length, listas: li.length })
      )
      .catch(() => {});
  }, [user]);

  const handleLogout = () => {
    logout();
    router.push('/principal', 'back', 'replace');
  };

  if (!user) return null;

  const inicial = user.nome.charAt(0).toUpperCase();

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <div className="perfil-header">
          <h1>Perfil</h1>
        </div>
      </IonHeader>
      <IonContent className="perfil-content">
        <div className="perfil-top">
          <div className="perfil-avatar">
            {user.avatarUrl ? <img src={user.avatarUrl} alt={user.nome} /> : inicial}
          </div>
          <div className="perfil-info">
            <h2>{user.nome}</h2>
            <p>{user.email}</p>
          </div>
        </div>

        <div className="perfil-stats">
          <div className="perfil-stat">
            <IonIcon icon={starOutline} />
            <div className="perfil-stat-num">{stats.avaliacoes}</div>
            <div className="perfil-stat-label">Avaliações</div>
          </div>
          <div className="perfil-stat">
            <IonIcon icon={bookmarkOutline} />
            <div className="perfil-stat-num">{stats.historicos}</div>
            <div className="perfil-stat-label">Estante</div>
          </div>
          <div className="perfil-stat">
            <IonIcon icon={listOutline} />
            <div className="perfil-stat-num">{stats.listas}</div>
            <div className="perfil-stat-label">Listas</div>
          </div>
        </div>

        <IonList style={{ background: 'transparent', padding: '0 8px' }}>
          <IonItem lines="none" style={{ '--background': 'transparent' } as React.CSSProperties}>
            <IonIcon
              slot="start"
              icon={notificationsOutline}
              style={{ color: '#ffd700', fontSize: 20 }}
            />
            <IonLabel>
              <h3 style={{ color: '#ffffff', fontSize: 14, fontWeight: 600 }}>
                Notificações de lançamento
              </h3>
              <p style={{ color: '#8a8aa0', fontSize: 12 }}>
                Avisar quando obras da watchlist estrearem
              </p>
            </IonLabel>
            <IonToggle
              checked={notifEnabled}
              onIonChange={(e) => toggleNotifications(e.detail.checked)}
            />
          </IonItem>
        </IonList>

        <div className="perfil-actions">
          <IonButton expand="block" fill="outline" color="danger" onClick={handleLogout}>
            <IonIcon slot="start" icon={logOutOutline} />
            Sair da conta
          </IonButton>
        </div>

        <IonToast
          isOpen={!!erro}
          message={erro ?? ''}
          duration={3000}
          color="danger"
          onDidDismiss={() => setErro(null)}
        />
      </IonContent>
    </IonPage>
  );
}