import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';

import { Pressable, View, StyleSheet, Text } from 'react-native';

import { colors, hand, Wordmark } from './Journal';

export default function AppTabs() {
  return (
    <Tabs>
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>

          <TabTrigger name="create" href="/create" asChild>
            <TabButton>Create</TabButton>
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild><TabButton>Profile</TabButton></TabTrigger>
        </CustomTabList>
      </TabList>
      <TabSlot />
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ref, ...props }: TabTriggerSlotProps) {
  return (
    <Pressable {...props} ref={ref as ComponentProps<typeof Pressable>['ref']} style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
      {isFocused && <View aria-hidden style={styles.marker} />}
      <Text style={[styles.tabText, isFocused && { color: colors.ink }]}>{children}</Text>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.tabListContainer}>
      <View style={styles.innerContainer}>
        <View style={{ marginRight: 'auto' }}><Wordmark size={26} /></View>
        {props.children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: { width: '100%', backgroundColor: colors.background, alignItems: 'center', paddingHorizontal: 18, paddingVertical: 6 },
  innerContainer: { flexDirection: 'row', alignItems: 'center', gap: 18, width: '100%', maxWidth: 636 },
  tab: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  tabText: { fontFamily: hand, fontSize: 20, color: colors.soft },
  marker: { position: 'absolute', left: -2, right: -2, bottom: 9, height: 9, backgroundColor: colors.lavender, transform: [{ rotate: '-2deg' }] },
  pressed: { opacity: 0.6 },
});
