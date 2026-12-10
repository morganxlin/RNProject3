import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Discussion } from './Discussion';
import { Friends } from './Friends';
import { WeeklyPick } from './WeeklyPick';
import { Action, colors, journal } from './Journal';
import TidbitCard from '@/components/TidbitCard';
import { BottomTabInset } from '@/constants/theme';
import { withSampleTidbits } from '@/lib/sample-tidbits';
import { errorMessage, getFeed, getMyProfile, setVisibility, type Tidbit, type Visibility } from '@/lib/tidbits';

const nextVisibility: Record<Visibility, Visibility> = {
  public: 'followers',
  followers: 'private',
  private: 'public',
};

export default function FeedScreen({ signedIn }: { signedIn: boolean }) {
  const [mode,setMode]=useState<'Everyone'|'Following'|'Find friends'>('Everyone');
  const [tidbits, setTidbits] = useState<Tidbit[]>([]);
  const [myUserId, setMyUserId] = useState<number>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');

    try {
      const profile=signedIn ? await getMyProfile() : null;
      if(controller.signal.aborted)return;
      setMyUserId(profile?.user_id);
      if(mode==='Find friends')return;
      if(mode==='Following' && !profile){setTidbits([]);return;}
      const feed = await getFeed(signedIn, controller.signal,mode==='Following'?profile?.user_id:undefined);
      if (!controller.signal.aborted) setTidbits(mode==='Following'?feed:withSampleTidbits(feed));
    } catch (error) {
      if (!controller.signal.aborted) setError(errorMessage(error));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [signedIn,mode]);

  useFocusEffect(useCallback(() => {
    void load();
    return () => request.current?.abort();
  }, [load]));

  async function changeVisibility(tidbit: Tidbit) {
    if (!myUserId || saving || tidbit.user_id !== myUserId) return;
    setSaving(true);
    setError('');
    try {
      await setVisibility(tidbit.tidbit_id, myUserId, nextVisibility[tidbit.visibility]);
      if (!request.current?.signal.aborted) await load();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Pressable style={styles.newButton} onPress={() => router.navigate('/create')}>
        <Text style={styles.newButtonText}>+ New Tidbit</Text>
      </Pressable>

      {error ? (
        <Pressable onPress={load} accessibilityRole="button">
          <Text style={styles.error}>{error} Tap to retry.</Text>
        </Pressable>
      ) : null}

      <View style={[journal.row,{paddingHorizontal:12,paddingBottom:8}]}>{(['Everyone','Following','Find friends'] as const).map(label=><Action key={label} label={(mode===label?'✓ ':'')+label} onPress={()=>{if(label!==mode){request.current?.abort();setTidbits([]);setMode(label);}}}/>)}</View>
      {mode==='Find friends' ? <Friends viewer={myUserId}/> : <FlatList
        data={tidbits}
        keyExtractor={(item) => String(item.tidbit_id)}
        renderItem={({ item }) => (
          <TidbitCard
            tidbit={item}
            footer={item.tidbit_id>0 && <View>{!!myUserId && <WeeklyPick post={item} viewer={myUserId}/>}<Discussion id={item.tidbit_id} owner={item.user_id} viewer={myUserId} reload={load}/></View> }
            onChangeVisibility={item.user_id === myUserId && !saving ? () => changeVisibility(item) : undefined}
          />
        )}
        refreshing={loading}
        onRefresh={load}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}><ActivityIndicator size="large" /></View>
          ) : error ? undefined : (
            <Text style={styles.empty}>{mode==='Following' ? (signedIn?'Find friends to see more tidbits here.':'Sign in to see your following feed.') : 'No tidbits yet.'}</Text>
          )
        }
        contentContainerStyle={{ paddingBottom: BottomTabInset + 16 }}
      />}
    </>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', marginTop: 40 },
  newButton: {
    backgroundColor: colors.ink,
    margin: 12,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  newButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  error: { color: '#b00020', marginHorizontal: 12 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
});
