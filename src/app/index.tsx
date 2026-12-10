import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AuthScreen from '@/components/AuthScreen';
import FeedScreen from '@/components/FeedScreen';
import { useSession } from '@/lib/auth';
import { errorMessage, signOut } from '@/lib/tidbits';

export default function Index() {
  const session = useSession();
  const [showAuth, setShowAuth] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  async function handleSignOut() {
    setError('');
    setSigningOut(true);
    try {
      await signOut();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {session === undefined ? (
        <ActivityIndicator style={styles.loading} size="large" />
      ) : showAuth && !session ? (
        <AuthScreen onCancel={() => setShowAuth(false)} onSignedIn={() => setShowAuth(false)} />
      ) : (
        <>
          <Pressable
            style={styles.action}
            accessibilityRole="button"
            disabled={signingOut}
            onPress={session ? handleSignOut : () => setShowAuth(true)}
          >
            <Text style={styles.label}>{session ? 'Sign out' : "Sign in to see friends’ tidbits"}</Text>
          </Pressable>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <FeedScreen key={session?.user.id ?? 'guest'} signedIn={!!session} />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fafafa' },
  loading: { flex: 1 },
  action: { padding: 12 },
  label: { textAlign: 'center', color: '#555' },
  error: { color: '#b00020', marginHorizontal: 12 },
});
