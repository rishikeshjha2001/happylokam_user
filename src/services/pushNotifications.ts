import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RoomDatabase from './roomDatabase';
import { API_URL } from './api';

const DEVICE_TOKEN_STORAGE_KEY = '@happylokam_device_push_token';
const DEVICE_ID_STORAGE_KEY = '@happylokam_unique_device_id';

let Notifications: any = null;
try {
  Notifications = require('expo-notifications');
  if (Notifications && typeof Notifications.setNotificationHandler === 'function') {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  }
} catch {
  Notifications = null;
}

/**
 * Generates a stable unique installation identifier for devices
 * when native FCM/APNS push tokens are unavailable (e.g. emulators or dev builds)
 */
async function getOrCreateInstallationId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) return existing;
    const newId = `dev_${Platform.OS}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    await AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, newId);
    return newId;
  } catch {
    return `inst_${Date.now()}`;
  }
}

/**
 * Register device for push notifications (FCM / Expo)
 * and sync token with backend /api/v1/users/device-token
 */
export async function registerForPushNotifications(): Promise<{
  success: boolean;
  pushToken: string | null;
  error?: string;
}> {
  try {
    let token: string | null = null;

    if (Notifications) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus === 'granted') {
        try {
          const expoPushTokenData = await Notifications.getExpoPushTokenAsync().catch(() => null);
          if (expoPushTokenData && expoPushTokenData.data) {
            token = expoPushTokenData.data;
          }
        } catch (tokenErr) {
          console.log('[Push] Native push token fetch fallback:', tokenErr);
        }
      }
    }

    if (!token) {
      token = await getOrCreateInstallationId();
    }

    await AsyncStorage.setItem(DEVICE_TOKEN_STORAGE_KEY, token);

    // Sync with backend if user is authenticated
    const authToken = await RoomDatabase.getAuthToken();
    if (authToken && token) {
      await syncDeviceTokenWithBackend(token, authToken).catch((e) => {
        console.log('[Push] Device token sync pending connection:', e?.message);
      });
    }

    return { success: true, pushToken: token };
  } catch (error: any) {
    console.warn('[Push] registerForPushNotifications error:', error);
    const fallbackId = await getOrCreateInstallationId();
    return { success: false, pushToken: fallbackId, error: error.message };
  }
}

/**
 * Sync push token with backend device-token endpoint
 */
export async function syncDeviceTokenWithBackend(
  pushToken: string,
  authToken?: string
): Promise<boolean> {
  try {
    const token = authToken || (await RoomDatabase.getAuthToken());
    if (!token) {
      return false;
    }

    const res = await fetch(`${API_URL}/users/device-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        platform: Platform.OS.toUpperCase(),
        pushToken,
        appVersion: '14.0.44',
      }),
    });

    const json = await res.json().catch(() => ({}));
    return res.ok && json.success === true;
  } catch (err) {
    console.warn('[Push] syncDeviceTokenWithBackend error:', err);
    return false;
  }
}

/**
 * Retrieve cached push token
 */
export async function getCachedPushToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(DEVICE_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export default {
  registerForPushNotifications,
  syncDeviceTokenWithBackend,
  getCachedPushToken,
};
