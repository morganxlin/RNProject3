import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { moodLabel } from '@/lib/moods';
import { WeeklyPick } from '@/components/WeeklyPick';
import AuthScreen from '@/components/AuthScreen';
import TidbitCard from '@/components/TidbitCard';
import { Discussion } from '@/components/Discussion';
import { Action, colors, Grain, hand, journal, Tape, Unfold } from '@/components/Journal';
import { BottomTabInset } from '@/constants/theme';
import { useSession } from '@/lib/auth';
import { errorMessage, follow, getMyProfile, getProfilePage, signOut, unfollow, updateMyProfile } from '@/lib/tidbits';

export default function Profile(){
  const session=useSession();
  const {id}=useLocalSearchParams<{id?:string}>();
  const selected = Number(id) || undefined;
  if(session===undefined)return <ActivityIndicator/>;
  if(!session && !selected)return <SafeAreaView style={journal.screen}><AuthScreen onCancel={()=>router.navigate('/')}/></SafeAreaView>;
  return <JournalProfile key={(session?.user.id || 'guest')+'-'+selected} signedIn={!!session} selected={selected}/>;
}

const icon={minWidth:40,minHeight:40,alignItems:'center',justifyContent:'center'} as const;
const glyph={fontSize:22,lineHeight:28,color:colors.soft};

function JournalProfile({selected,signedIn}:{selected?:number;signedIn:boolean}){
  const [data,setData]=useState<Awaited<ReturnType<typeof getProfilePage>>>();
  const [viewer,setViewer]=useState<number>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const request=useRef(0);
  const [edit,setEdit]=useState(false);
  const [settings,setSettings]=useState(false);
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
    <Grain />
    {!!error && <View style={journal.panel}><Text style={journal.error}>{error}</Text><Action label="Retry" onPress={reload}/></View>}
    {!data ? !error && <ActivityIndicator/> : <FlatList data={data.posts} keyExtractor={t=>String(t.tidbit_id)} contentContainerStyle={{paddingBottom:BottomTabInset+20}}
      ListHeaderComponent={<View style={{paddingHorizontal:16,maxWidth:672,width:'100%',alignSelf:'center'}}><View style={[journal.panel,{margin:0,marginTop:16,marginBottom:4,padding:14,gap:4}]}>
        <Tape color={colors.sage} tilt={2} />
        {data.user.avatar_url && <Image source={{uri:data.user.avatar_url}} style={{width:84,height:84,borderWidth:5,borderBottomWidth:14,borderColor:'#fff',transform:[{rotate:'-3deg'}],boxShadow:'1px 2px 6px rgba(74,52,40,0.2)'}}/>}
        <Text style={journal.heading}>{data.user.display_name || data.user.username}</Text>
        <Text style={journal.note}>@{data.user.username}</Text>{!!data.user.bio && <Text style={journal.text}>{data.user.bio}</Text>}
        <View style={[journal.row,{justifyContent:'space-between'}]}>
          <Text style={journal.text}>{data.stats?.follower_count ?? 0} followers · {data.stats?.following_count ?? 0} following</Text>
          {viewer===data.user.user_id && <Action label="★ Favorites" onPress={()=>router.push('/weekly-favorites')}/>}
        </View>
        {viewer===data.user.user_id ? <View style={{position:'absolute',top:4,right:6,flexDirection:'row'}}>
            <Pressable accessibilityRole="button" accessibilityLabel={edit?'Cancel editing':'Edit profile'} accessibilityState={{expanded:edit}} style={icon}
              onPress={()=>{setName(data.user.display_name);setBio(data.user.bio || '');setEdit(!edit);}}><Text style={[glyph,edit && {color:colors.accent}]}>{'✎\uFE0E'}</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Settings" accessibilityState={{expanded:settings}} style={icon}
              onPress={()=>setSettings(!settings)}><Text style={[glyph,settings && {color:colors.accent}]}>{'⚙\uFE0E'}</Text></Pressable>
          </View> :
          <View style={journal.row}>
            {!!viewer && <Action disabled={busy} label={data.following?'Unfollow':'Follow'} onPress={()=>save(async()=>{
              if(data.following)await unfollow(data.user.user_id,viewer);else await follow(data.user.user_id);
            })}/>}
            <Action label={viewer?'My profile':'Sign in'} onPress={()=>router.setParams({id:''})}/>
          </View>}
        {settings && viewer===data.user.user_id && <Unfold style={journal.row}>
          <Action label="Sign out" disabled={busy} onPress={async()=>{
            setBusy(true);setError('');
            try{await signOut();}catch(e){setError(errorMessage(e));setBusy(false);}
          }}/>
        </Unfold>}
        {edit && <><TextInput style={journal.input} value={name} placeholder="Display name" maxLength={60} onChangeText={setName}/>
          <TextInput style={journal.input} value={bio} placeholder="Bio" multiline onChangeText={setBio}/>
          <Action disabled={busy||!name.trim()} label="Save profile" onPress={()=>save(async()=>{await updateMyProfile(viewer!,{display_name:name.trim(),bio:bio.trim()});setEdit(false);})}/></>}
        {data.posts.some(p=>p.mood) && <View accessibilityLabel="Recent moods" style={[journal.row,{gap:8,marginTop:4}]}>
          {[...new Set(data.posts.map(p=>moodLabel(p.mood ?? '')).filter(Boolean))].slice(0,5).map((mood,i)=><Text key={mood} style={{fontFamily:hand,fontSize:18,color:colors.ink,backgroundColor:[colors.lavender,colors.butter,colors.sage,colors.rose][i%4],paddingHorizontal:8,transform:[{rotate:(i%2?1.5:-1.5)+'deg'}]}}>{mood}</Text>)}
        </View>}
      </View></View>}
      ListEmptyComponent={<Text style={[journal.note,{margin:18,textAlign:'center'}]}>No visible tidbits yet.</Text>}
      renderItem={({item})=><TidbitCard tidbit={item} footer={<Discussion id={item.tidbit_id} owner={item.user_id} viewer={viewer} reload={reload} star={!!viewer && <WeeklyPick viewer={viewer} post={item} changed={reload}/>}/>}/>}/>}
  </SafeAreaView>;
}
