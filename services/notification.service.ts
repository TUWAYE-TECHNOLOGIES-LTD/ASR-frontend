import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const RENEWAL_REMINDER_KEY = 'tuwaye_renewal_reminder_id';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureNotificationPermissions() {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.warn('[notifications] permission error', error);
    return false;
  }
}

export async function scheduleRenewalReminder(expiresAt: string, amount: number) {
  try {
    const hasPermission = await ensureNotificationPermissions();
    if (!hasPermission) return null;

    await cancelRenewalReminder();

    const expiryDate = new Date(expiresAt);
    const reminderDate = new Date(expiryDate.getTime() - 2 * 24 * 60 * 60 * 1000);
    const triggerDate = reminderDate > new Date() ? reminderDate : new Date(Date.now() + 5000);

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Subscription renewal reminder',
        body: `Your premium plan will renew on ${expiryDate.toLocaleDateString()} for UGX ${amount.toLocaleString()}.`,
        data: { type: 'renewal-reminder' },
      },
      trigger: triggerDate,
    });

    await AsyncStorage.setItem(RENEWAL_REMINDER_KEY, identifier);
    return identifier;
  } catch (error) {
    console.warn('[notifications] schedule error', error);
    return null;
  }
}

export async function cancelRenewalReminder() {
  try {
    const storedId = await AsyncStorage.getItem(RENEWAL_REMINDER_KEY);
    if (storedId) {
      await Notifications.cancelScheduledNotificationAsync(storedId);
      await AsyncStorage.removeItem(RENEWAL_REMINDER_KEY);
    }
  } catch (error) {
    console.warn('[notifications] cancel error', error);
  }
}
