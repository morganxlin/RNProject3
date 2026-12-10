// components/AuthScreen.tsx — simple email + password sign in / sign up.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { errorMessage, signIn, signUp } from '../lib/tidbits';

export default function AuthScreen({ onCancel, onSignedIn }: {
  onCancel?: () => void;
  onSignedIn?: () => void;
}) {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'signIn') {
        await signIn(email.trim(), password);
        onSignedIn?.();
      } else {
        const { session } = await signUp(email.trim(), password, username.trim() || undefined);
        if (session) {
          onSignedIn?.();
        } else {
          setNotice('Check your email for the confirmation link, then sign in.');
          setMode('signIn');
          setPassword('');
        }
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Tidbits</Text>
      <TextInput style={styles.input} placeholder="Email" autoCapitalize="none" keyboardType="email-address" autoComplete="email"
        value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Password (6+ characters)" secureTextEntry autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
        value={password} onChangeText={setPassword} />
      {mode === 'signUp' && (
        <TextInput style={styles.input} placeholder="Username (optional)" autoCapitalize="none"
          value={username} maxLength={30} onChangeText={setUsername} />
      )}
      <Pressable style={[styles.button, busy && { opacity: 0.5 }]} onPress={submit} accessibilityRole="button" disabled={busy || !email.trim() || !password}>
        <Text style={styles.buttonText}>{mode === 'signIn' ? 'Sign in' : 'Create account'}</Text>
      </Pressable>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {notice ? <Text accessibilityLiveRegion="polite" style={styles.link}>{notice}</Text> : null}
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
        setError('');
        setNotice('');
        setMode(mode === 'signIn' ? 'signUp' : 'signIn');
      }}>
        <Text style={styles.link}>
          {mode === 'signIn' ? 'New here? Create an account' : 'Have an account? Sign in'}
        </Text>
      </Pressable>
      {onCancel ? (
        <Pressable onPress={onCancel} accessibilityRole="button" disabled={busy}>
          <Text style={styles.link}>Back to feed</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 32, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 12, fontSize: 16 },
  button: { backgroundColor: '#222', padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '600', fontSize: 16 },
  error: { color: '#b00020', textAlign: 'center' },
  link: { textAlign: 'center', color: '#555', marginTop: 8 },
});
