import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

export type PermissionState = 'granted' | 'denied' | 'undetermined';

function mapStatus(status: string): PermissionState {
  if (status === 'granted') return 'granted';
  if (status === 'denied') return 'denied';
  return 'undetermined';
}

export async function getNotificationPermissionStatus(): Promise<PermissionState> {
  try {
    const result = await Notifications.getPermissionsAsync();
    return mapStatus(result.status);
  } catch {
    return 'undetermined';
  }
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  try {
    const result = await Notifications.requestPermissionsAsync();
    return mapStatus(result.status);
  } catch {
    return 'denied';
  }
}

export async function getLocationPermissionStatus(): Promise<PermissionState> {
  try {
    const result = await Location.getForegroundPermissionsAsync();
    return mapStatus(result.status);
  } catch {
    return 'undetermined';
  }
}

export async function requestLocationPermission(): Promise<PermissionState> {
  try {
    const result = await Location.requestForegroundPermissionsAsync();
    return mapStatus(result.status);
  } catch {
    return 'denied';
  }
}
