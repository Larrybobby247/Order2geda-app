import { useState } from 'react';
import * as Location from 'expo-location';
import { api } from '@/lib/api';

// GPS -> backend reverse geocode (/geo/reverse) -> Nigerian state + candidate areas. The member always confirms the result.
export function useLocate(onFound: (r: { state: string; area?: string; candidates?: string[] }) => void) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const locate = async () => {
    setErr(''); setBusy(true);
    try {
      const p = await Location.requestForegroundPermissionsAsync();
      if (!p.granted) throw new Error('Location permission was denied. You can choose your area manually.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const r = await api(`/geo/reverse?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`);
      if (!r.state) throw new Error('We could not match that to a Nigerian state. Please choose it manually.');
      onFound(r);
    } catch (e: any) { setErr(e.message || 'We could not get your location. Please choose it manually.'); }
    finally { setBusy(false); }
  };
  return { locate, busy, err };
}
