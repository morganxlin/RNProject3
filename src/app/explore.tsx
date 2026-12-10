import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { errorMessage, getTodaysPrompt } from '@/lib/tidbits';

export default function TabTwoScreen() {
  const insets = useSafeAreaInsets();
  const [prompt, setPrompt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    void getTodaysPrompt()
      .then((row) => { if (active) setPrompt(row?.prompt_text ?? null); })
      .catch((error) => { if (active) setError(errorMessage(error)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));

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
          Today&apos;s Prompt
        </ThemedText>
        {loading ? <ActivityIndicator /> : (
          <ThemedText style={styles.prompt}>{error || prompt || 'No prompt today.'}</ThemedText>
        )}
      </ThemedView>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fafafa' },
  container: { gap: Spacing.three },
  prompt: { color: '#111111', textAlign: 'center' },
});
