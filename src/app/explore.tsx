import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function TabTwoScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.four,
        paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
        paddingHorizontal: Spacing.four,
      }}>
      <ThemedView style={[styles.container, { backgroundColor: 'transparent' }]}>
        <ThemedText type="subtitle" style={{ textAlign: 'center', color: '#111111', fontFamily: 'Noteworthy' }}>
          Today's Prompt
        </ThemedText>
      </ThemedView>
    </ScrollView>
  );
};

// Borrowed StyleSheet from Index
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fafafa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  newButton: {
    backgroundColor: '#3b6ef5',
    margin: 12,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  newButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  error: { color: 'red', marginHorizontal: 12 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
  container: { gap: Spacing.three, },
});