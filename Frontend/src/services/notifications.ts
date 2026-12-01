import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';

const STORAGE_KEY = '@cinetrack:scheduled_notifs';

const getScheduled = async (): Promise<Record<number, number>> => {
  const { value } = await Preferences.get({ key: STORAGE_KEY });
  return value ? JSON.parse(value) : {};
};

const saveScheduled = async (map: Record<number, number>) => {
  await Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(map) });
};

export const notificationsService = {
  async requestPermission(): Promise<boolean> {
    const { display } = await LocalNotifications.requestPermissions();
    return display === 'granted';
  },

  async scheduleReleaseNotification(params: {
    obraId: number;
    titulo: string;
    dataLancamento: string; // ISO
  }): Promise<void> {
    const granted = await this.requestPermission();
    if (!granted) return;

    const releaseDate = new Date(params.dataLancamento);
    if (releaseDate <= new Date()) return; // já lançou, ignora

    // Cancela agendamento anterior pra essa obra, se houver
    await this.cancelForObra(params.obraId);

    const notificationId = params.obraId; // reusa o id da obra

    await LocalNotifications.schedule({
      notifications: [{
        id: notificationId,
        title: '🎬 Lançamento hoje!',
        body: `${params.titulo} estreia hoje. Já marcou na agenda?`,
        schedule: { at: releaseDate },
        sound: 'beep.wav',
      }],
    });

    const scheduled = await getScheduled();
    scheduled[params.obraId] = notificationId;
    await saveScheduled(scheduled);
  },

  async cancelForObra(obraId: number): Promise<void> {
    const scheduled = await getScheduled();
    if (!scheduled[obraId]) return;

    await LocalNotifications.cancel({
      notifications: [{ id: scheduled[obraId] }],
    });

    delete scheduled[obraId];
    await saveScheduled(scheduled);
  },
};