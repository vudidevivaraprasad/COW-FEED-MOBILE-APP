import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts, DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import { ShieldCheck, ShoppingBag, Sprout } from 'lucide-react-native';
import { Shop } from './src/Shop';
import { Admin } from './src/Admin';
import { colors, styles } from './src/ui';

export default function App() {
  const [route, setRoute] = useState<'shop' | 'admin'>('shop');
  const [fontsLoaded, fontError] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_700Bold, DMSerifDisplay_400Regular });
  return <SafeAreaProvider><StatusBar style="dark" />
    <SafeAreaView style={styles.page}>
      {!fontsLoaded && !fontError ? <View style={[styles.flex, { justifyContent: 'center' }]}><ActivityIndicator color={colors.green} size="large" /></View> : <>
        <View style={app.header}>
          <View style={styles.row}><View style={app.mark}><Sprout size={24} color={colors.lime} /></View><View>
            <Text style={app.brand}>FIELD <Text style={{ color: '#8e9b57' }}>&</Text> HERD</Text>
            <Text style={app.tagline}>FEED & FARM ESSENTIALS</Text>
          </View></View>
          <Text style={app.edition}>{route === 'shop' ? 'THE FARM SHOP' : 'ADMIN'}</Text>
        </View>
        <View style={[styles.flex, route !== 'shop' && { display: 'none' }]}><Shop active={route === 'shop'} /></View>
        {route === 'admin' && <Admin />}
        <View accessibilityRole="tablist" style={app.nav}>
          {([{ value: 'shop', label: 'Shop', Icon: ShoppingBag }, { value: 'admin', label: 'Admin', Icon: ShieldCheck }] as const).map(({ value, label, Icon }) =>
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: route === value }} key={value} onPress={() => setRoute(value)} style={[app.tab, route === value && app.selected]}>
              <Icon size={21} color={route === value ? colors.green : colors.muted} /><Text style={[app.tabText, route === value && { color: colors.green }]}>{label}</Text>
            </Pressable>)}
        </View>
      </>}
    </SafeAreaView>
  </SafeAreaProvider>;
}

const app = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingVertical: 15, backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mark: { width: 40, height: 40, backgroundColor: colors.green, justifyContent: 'center', alignItems: 'center' },
  brand: { fontFamily: 'DMSans_700Bold', fontSize: 15, color: colors.green },
  tagline: { fontFamily: 'DMSans_700Bold', fontSize: 8, color: colors.muted, marginTop: 4 },
  edition: { fontFamily: 'DMSans_700Bold', fontSize: 9, color: colors.muted, flexShrink: 1, textAlign: 'right' },
  nav: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line, paddingHorizontal: 20, paddingVertical: 6, gap: 12 },
  tab: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 4 },
  selected: { backgroundColor: colors.pale },
  tabText: { fontFamily: 'DMSans_700Bold', fontSize: 12, color: colors.muted },
});