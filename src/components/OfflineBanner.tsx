import React from 'react';
import { Text } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnline } from '@/hooks/useNetwork';
import { colors, fonts } from '@/theme';

export function OfflineBanner() {
  const online = useOnline(); const ins = useSafeAreaInsets();
  if (online) return null;
  return (
    <Animated.View entering={FadeInUp} exiting={FadeOutUp} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.deep, paddingTop: ins.top + 4, paddingBottom: 6, alignItems: 'center', zIndex: 99 }}>
      <Text style={{ color: '#fff', fontFamily: fonts.semi, fontSize: 12 }}>You're offline. Showing saved data; some actions are unavailable.</Text>
    </Animated.View>
  );
}
