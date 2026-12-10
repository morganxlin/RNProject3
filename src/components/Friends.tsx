import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { errorMessage, findPeople, follow, unfollow } from '@/lib/tidbits';
import { Action, journal } from './Journal';

export function Friends({viewer}:{viewer?:number}){
  const [term,setTerm]=useState('');
  const [people,setPeople]=useState<Awaited<ReturnType<typeof findPeople>>>([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(()=>{findPeople(term,viewer).then(rows=>{if(active){setPeople(rows);setError('');}}).catch(e=>{if(active)setError(errorMessage(e));}).finally(()=>{if(active)setLoading(false);});},200);
    return ()=>{active=false;clearTimeout(timer);};
  },[term,viewer]);
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:10}}>
    <TextInput accessibilityLabel="Search people" placeholder="Name or @username" value={term} onChangeText={s=>{setTerm(s.replace(/^@/,''));setLoading(true);}} style={journal.input}/>
    {loading ? <Text>Searching…</Text> : !people.length && <Text>No matching people.</Text>}
    {!!error && <Text style={journal.error}>{error}</Text>}
    {!loading && people.map(p=><View key={p.user_id} style={journal.row}>
      <Action label={p.display_name+' · @'+p.username} onPress={()=>router.navigate({pathname:'/profile',params:{id:p.user_id}})}/>
      {!!viewer && <Action label={p.following?'Unfollow':'Follow'} disabled={busy} onPress={async()=>{
        setBusy(true);
        try{if(p.following)await unfollow(p.user_id,viewer);else await follow(p.user_id);
          setPeople(rows=>rows.map(u=>u.user_id===p.user_id?{...u,following:!p.following}:u));
        }catch(e){setError(errorMessage(e));}finally{setBusy(false);}
      }}/>}
    </View>)}
  </ScrollView>;
}
