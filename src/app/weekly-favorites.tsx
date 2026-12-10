import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AuthScreen from '@/components/AuthScreen';
import { Action, journal } from '@/components/Journal';
import TidbitCard from '@/components/TidbitCard';
import { useSession } from '@/lib/auth';
import { errorMessage, forgetPick, getMyProfile, getWeeklyFavorites, type WeeklyFavorite } from '@/lib/tidbits';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/profile');
}

export default function WeeklyFavorites() {
  const session = useSession();
  const {week} = useLocalSearchParams<{week?: string}>();
  if (session === undefined) return <ActivityIndicator />;
  if (!session) return <SafeAreaView style={journal.screen}><AuthScreen onCancel={goBack} /></SafeAreaView>;
  return <Picks key={session.user.id + (week ?? '')} week={week} />;
}

function Picks({week}: {week?: string}) {
  const [rows, setRows] = useState<WeeklyFavorite[]>([]);
  const [viewer, setViewer] = useState<number>();
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<number>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    async function load() {
      const me = await getMyProfile();
      if (!me) throw Error('Profile unavailable.');
      const picks = await getWeeklyFavorites(me.user_id, week);
      if (active) {
        setViewer(me.user_id);
        setRows(picks);
      }
    }
    load().catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  // Changing retry requests a fresh read after a failed load.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [week, retry]));

  async function remove(id: number) {
    if (!viewer || removing !== undefined) return;
    setRemoving(id);
    try {
      await forgetPick(viewer, id);
      setRows(current => current.filter(pick => pick.favorite_id !== id));
      setError('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setRemoving(undefined);
    }
  }

  return <SafeAreaView style={journal.screen}>
    <FlatList data={rows} keyExtractor={pick => String(pick.favorite_id)}
      ListHeaderComponent={<View style={journal.panel}>
        <View style={journal.row}><Action label="Back" onPress={goBack} /></View>
        <Text style={journal.heading}>Weekly favorites</Text>
        {!!error && <><Text style={journal.error}>{error}</Text><Action label="Retry" onPress={()=>setRetry(!retry)} /></>}
      </View>}
      ListEmptyComponent={loading ? <ActivityIndicator /> : !error ? <Text style={{margin:16}}>No weekly favorites saved{week ? ' for this week' : ''} yet.</Text> : undefined}
      renderItem={({item,index})=><View>
        {rows[index-1]?.week_start_date !== item.week_start_date && <Text style={{fontSize:22,fontWeight:'600',margin:12}}>Week of {item.week_start_date}</Text>}
        <View style={{marginHorizontal:16,gap:4}}>
          <Text style={{fontWeight:'700'}}>{item.category?.category_name}</Text>
          {!!item.note && <Text>{item.note}</Text>}
        </View>
        {item.tidbit ? <TidbitCard tidbit={item.tidbit} /> : <Text style={{margin:16}}>Post unavailable</Text>}
        <View style={[journal.row,{margin:12}]}><Action label="Remove favorite" disabled={removing!==undefined} onPress={()=>remove(item.favorite_id)}/></View>
      </View>}/>
  </SafeAreaView>;
}
