import { useCallback, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { router, useFocusEffect } from 'expo-router';
import { Action, colors, Doodle, Grain, hand, journal, serif, Slogan, Sticker, Torn, Wordmark } from '@/components/Journal';
import AuthScreen from '@/components/AuthScreen';
import FeedScreen from '@/components/FeedScreen';
import { useSession } from '@/lib/auth';
import { getTodaysPrompt } from '@/lib/tidbits';

export default function Index() {
  const session = useSession();
  const [prompt,setPrompt]=useState<Awaited<ReturnType<typeof getTodaysPrompt>>>(null);
  useFocusEffect(useCallback(()=>{
    let active=true;
    getTodaysPrompt().then(row=>{if(active)setPrompt(row);}).catch(()=>{if(active)setPrompt(null);});
    return ()=>{active=false;};
  },[]));
  const [showAuth, setShowAuth] = useState(false);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Grain />
      {session === undefined ? (
        <ActivityIndicator style={styles.loading} size="large" />
      ) : showAuth && !session ? (
        <AuthScreen onCancel={() => setShowAuth(false)} onSignedIn={() => setShowAuth(false)} />
      ) : (
        <>
          <View style={styles.masthead}>
            <View style={styles.top}>
              {/* On the web the tab bar already carries the wordmark */}
              {Platform.OS === 'web' ? <View style={{flex:1,paddingRight:12}}><Slogan /></View> : <View>
                <Wordmark size={34} />
                <Doodle glyph="✿" color={colors.rose} size={18} tilt={-14} style={{position:'absolute',right:-24,top:0}} />
              </View>}
              <Sticker label="New tidbit" tilt={3} color={colors.rose} onPress={() => router.navigate('/create')}>
                <Text style={styles.sticker}>＋ New</Text>
              </Sticker>
            </View>
            {Platform.OS !== 'web' && <Slogan />}
            {!!prompt && <Pressable accessibilityRole="button" accessibilityLabel={'Answer today’s prompt: '+prompt.prompt_text} style={styles.prompt}
              onPress={()=>router.navigate({pathname:'/create',params:{promptId:String(prompt.prompt_id),question:prompt.prompt_text}})}>
              <View style={styles.promptBody}>
                <View style={styles.top}>
                  <Text style={journal.note}>✦ today’s prompt</Text>
                  <Text style={journal.link}>Answer</Text>
                </View>
                <Text style={styles.promptText}>{prompt.prompt_text}</Text>
              </View>
              <Torn />
            </Pressable>}
            {!session && <View style={{alignSelf:'flex-end'}}>
              <Action quiet label="Sign in to see friends’ tidbits" onPress={() => setShowAuth(true)} />
            </View>}
          </View>
          <FeedScreen key={session?.user.id ?? 'guest'} signedIn={!!session} />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor:colors.background },
  loading: { flex: 1 },
  masthead: { paddingHorizontal: 18, paddingTop: 6, gap: 2, maxWidth: 672, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sticker: { fontFamily: hand, fontSize: 20, color: colors.ink },
  prompt: { backgroundColor: colors.butter, marginTop: 6, marginRight: 14, transform: [{ rotate: '-0.8deg' }] },
  promptBody: { paddingHorizontal: 14, paddingTop: 2, paddingBottom: 4 },
  promptText: { fontFamily: serif, fontSize: 17, lineHeight: 23, color: colors.ink },
});
