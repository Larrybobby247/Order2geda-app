import React from 'react';
import { View } from 'react-native';
import { Screen } from '@/components/ui';
import { Header } from '@/components/Header';
import { StaffNav, TwoFactorCard } from '@/components/StaffUI';
export default function ModeratorSecurity() { return <Screen pad={false}><Header title="Account security" /><StaffNav current="security" /><View style={{ padding: 16 }}><TwoFactorCard /></View></Screen>; }
