import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { api } from './api';

export type Picked = { uri: string };

async function ensure(kind: 'camera' | 'library') {
  const p = kind === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (p.granted) return true;
  Alert.alert(kind === 'camera' ? 'Camera access needed' : 'Photo access needed', 'Please allow access in Settings to continue.', [{ text: 'Not now', style: 'cancel' }, { text: 'Open Settings', onPress: () => Linking.openSettings() }]);
  return false;
}
async function launch(kind: 'camera' | 'library'): Promise<Picked | null> {
  if (!(await ensure(kind))) return null;
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsEditing: false };
  const r = kind === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  return r.canceled || !r.assets?.[0] ? null : { uri: r.assets[0].uri };
}
/** Photo or camera chooser. Permissions are requested only at this moment. */
export const chooseImage = (): Promise<Picked | null> =>
  new Promise((resolve) => {
    Alert.alert('Add a photo', undefined, [
      { text: 'Take photo', onPress: () => launch('camera').then(resolve, () => resolve(null)) },
      { text: 'Choose from library', onPress: () => launch('library').then(resolve, () => resolve(null)) },
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
    ], { cancelable: true, onDismiss: () => resolve(null) });
  });

/** Compress on-device, then upload straight to Cloudinary using the backend's signed-upload endpoint (the API secret never reaches the app). */
export async function uploadImage(uri: string, kind = 'product'): Promise<string> {
  const small = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 1600 } }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG });
  const s = await api(`/uploads/sign?kind=${kind}`);
  if (!s.cloudName || !s.apiKey) throw new Error('Image uploads are not configured on the server yet.');
  const fd = new FormData();
  fd.append('file', { uri: small.uri, name: `o2g-${Date.now()}.jpg`, type: 'image/jpeg' } as any);
  fd.append('api_key', String(s.apiKey)); fd.append('timestamp', String(s.timestamp)); fd.append('folder', s.folder); fd.append('signature', s.signature);
  let r: any;
  try { r = await (await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, { method: 'POST', body: fd })).json(); }
  catch { throw new Error('Upload failed. Check your connection and try again.'); }
  if (!r.secure_url) throw new Error(r.error?.message || 'Upload failed. Please try again.');
  return r.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_900/');
}
