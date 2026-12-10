import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { moodLabel } from '@/lib/moods';
import { WeeklyPick } from '@/components/WeeklyPick';
import AuthScreen from '@/components/AuthScreen';
import TidbitCard from '@/components/TidbitCard';
import { Discussion } from '@/components/Discussion';
import { Action, journal } from '@/components/Journal';
import { BottomTabInset } from '@/constants/theme';
import { useSession } from '@/lib/auth';
import { errorMessage, follow, getMyProfile, getProfilePage, unfollow, updateMyProfile } from '@/lib/tidbits';

export default function Profile(){
  const session=useSession();
  const {id}=useLocalSearchParams<{id?:string}>();
  const selected = Number(id) || undefined;
  if(session===undefined)return <ActivityIndicator/>;
  if(!session && !selected)return <SafeAreaView style={journal.screen}><AuthScreen onCancel={()=>router.navigate('/')}/></SafeAreaView>;
  return <JournalProfile key={(session?.user.id || 'guest')+'-'+selected} signedIn={!!session} selected={selected}/>;
}

function JournalProfile({selected,signedIn}:{selected?:number;signedIn:boolean}){
  const [data,setData]=useState<Awaited<ReturnType<typeof getProfilePage>>>();
  const [viewer,setViewer]=useState<number>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const request=useRef(0);
  const [edit,setEdit]=useState(false);
  const [name,setName]=useState('');
  const [bio,setBio]=useState('');
  const reload=useCallback(async()=>{
    const current=++request.current;
    try {
      const me=signedIn ? await getMyProfile():null;
      const id=selected || me?.user_id;
      if(!id) throw Error('Profile unavailable.');
      const page=await getProfilePage(id,me?.user_id);
      if(current===request.current){setData(page);setViewer(me?.user_id);setError('');}
    } catch(e){if(current===request.current)setError(errorMessage(e));}
  },[selected,signedIn]);
  useFocusEffect(useCallback(()=>{
    void reload();
    return ()=>{request.current++;};
  },[reload]));
  async function save(action:()=>Promise<void>){
    setBusy(true);setError('');
    try{await action();reload();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}
  }
  return <SafeAreaView style={journal.screen} edges={['top']}>
    {!!error && <View style={journal.panel}><Text style={journal.error}>{error}</Text><Action label="Retry" onPress={reload}/></View>}
    {!data ? !error && <ActivityIndicator/> : <FlatList data={data.posts} keyExtractor={t=>String(t.tidbit_id)} contentContainerStyle={{paddingBottom:BottomTabInset+20}}
      ListHeaderComponent={<View style={journal.panel}>
        {data.user.avatar_url && <Image source={{uri:data.user.avatar_url}} style={{width:64,height:64,borderRadius:32}}/>}
        <Text style={journal.heading}>{data.user.display_name || data.user.username}</Text>
        <Text>@{data.user.username}</Text>{!!data.user.bio && <Text>{data.user.bio}</Text>}
        <Text>{data.stats?.follower_count ?? 0} followers · {data.stats?.following_count ?? 0} following</Text>
        {viewer===data.user.user_id ? <Action label={edit?'Cancel editing':'Edit profile'} onPress={()=>{setName(data.user.display_name);setBio(data.user.bio || '');setEdit(!edit);}}/> :
          <View style={journal.row}>
            {!!viewer && <Action disabled={busy} label={data.following?'Unfollow':'Follow'} onPress={()=>save(async()=>{
              if(data.following)await unfollow(data.user.user_id,viewer);else await follow(data.user.user_id);
            })}/>}
            <Action label={viewer?'My profile':'Sign in'} onPress={()=>router.setParams({id:''})}/>
          </View>}
        {edit && <><TextInput style={journal.input} value={name} placeholder="Display name" maxLength={60} onChangeText={setName}/>
          <TextInput style={journal.input} value={bio} placeholder="Bio" multiline onChangeText={setBio}/>
          <Action disabled={busy||!name.trim()} label="Save profile" onPress={()=>save(async()=>{await updateMyProfile(viewer!,{display_name:name.trim(),bio:bio.trim()});setEdit(false);})}/></>}
        {data.posts.some(p=>p.mood) && <View style={journal.row}>
          <Text style={{fontWeight:'600'}}>Recent moods</Text>
          {[...new Set(data.posts.map(p=>moodLabel(p.mood ?? '')).filter(Boolean))].slice(0,5).map(mood=><Text key={mood} style={{backgroundColor:'#eee5f8',padding:6,borderRadius:8}}>{mood}</Text>)}
        </View>}
        {viewer===data.user.user_id && viewer && <Action label="Weekly favorites" onPress={()=>router.push('/weekly-favorites')}/>}
        <Text style={{fontWeight:'700'}}>Recent tidbits</Text>
      </View>}
      ListEmptyComponent={<Text style={{margin:16}}>No visible tidbits yet.</Text>}
      renderItem={({item})=><TidbitCard tidbit={item} footer={<View>{!!viewer && <WeeklyPick viewer={viewer} post={item} changed={reload}/>}<Discussion id={item.tidbit_id} owner={item.user_id} viewer={viewer} reload={reload}/></View>}/>}/>}
  </SafeAreaView>;
}
