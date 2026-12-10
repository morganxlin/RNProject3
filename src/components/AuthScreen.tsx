// components/AuthScreen.tsx — simple email + password sign in / sign up.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, hand, journal, Slogan, Wordmark } from './Journal';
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
      <View style={{alignItems:'center',gap:8,marginBottom:16}}><View><Wordmark size={56} /></View><Slogan /></View>
      <TextInput style={styles.input} placeholderTextColor={colors.soft} placeholder="Email" autoCapitalize="none" keyboardType="email-address" autoComplete="email"
        value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholderTextColor={colors.soft} placeholder="Password (6+ characters)" secureTextEntry autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
        value={password} onChangeText={setPassword} />
      {mode === 'signUp' && (
        <TextInput style={styles.input} placeholderTextColor={colors.soft} placeholder="Username (optional)" autoCapitalize="none"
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
  container: { flexGrow: 1, justifyContent: 'center', padding: 28, gap: 14, maxWidth: 440, width: '100%', alignSelf: 'center' },
  input: journal.input,
  button: {
    backgroundColor: colors.ink, padding: 12, alignItems: 'center', marginTop: 10, transform: [{ rotate: '-0.6deg' }],
    borderTopLeftRadius: 3, borderTopRightRadius: 10, borderBottomRightRadius: 3, borderBottomLeftRadius: 9,
  },
  buttonText: { color: colors.paper, fontFamily: hand, fontSize: 20 },
  error: { ...journal.error, textAlign: 'center' },
  link: { ...journal.quiet, textAlign: 'center', marginTop: 6 },
});
