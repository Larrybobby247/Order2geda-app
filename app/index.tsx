import { View } from 'react-native';
import { colors } from '@/theme';
// The auth/onboarding gate in _layout.tsx redirects away from here as soon as the session is known.
export default function Index() { return <View style={{ flex: 1, backgroundColor: colors.deep }} />; }
