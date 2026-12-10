import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { router, useFocusEffect } from 'expo-router';
import { Action, journal, colors } from '@/components/Journal';
import AuthScreen from '@/components/AuthScreen';
import FeedScreen from '@/components/FeedScreen';
import { useSession } from '@/lib/auth';
import { errorMessage, getTodaysPrompt, signOut } from '@/lib/tidbits';

export default function Index() {
  const session = useSession();
  const [prompt,setPrompt]=useState<Awaited<ReturnType<typeof getTodaysPrompt>>>(null);
  useFocusEffect(useCallback(()=>{
    let active=true;
    getTodaysPrompt().then(row=>{if(active)setPrompt(row);}).catch(()=>{if(active)setPrompt(null);});
    return ()=>{active=false;};
  },[]));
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
          <View style={{paddingHorizontal:16,paddingTop:12}}><Text style={journal.heading}>Tidbits</Text>
          {!!prompt && <Text style={{backgroundColor:colors.lavender,padding:10,borderRadius:12,marginTop:6}}>Today’s prompt · {prompt.prompt_text}</Text>}
          {prompt && <Action label="Answer today’s prompt" onPress={()=>router.navigate({pathname:'/create',params:{promptId:String(prompt.prompt_id),question:prompt.prompt_text}})}/>}</View>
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
  screen: { flex: 1, backgroundColor:colors.background },
  loading: { flex: 1 },
  action: { padding: 12 },
  label: { textAlign: 'center', color: '#555' },
  error: { color: '#b00020', marginHorizontal: 12 },
});
