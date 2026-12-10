import { useState } from 'react';
import { View, TextInput, Text, Pressable } from 'react-native';
import { Action, colors, journal } from './Journal';
import { searchCatalog, browseSpotify, connectSpotify, pickApple, type Choice, type Shelf, type Song } from '@/lib/music';

export function MusicPicker({owner, select}: {owner:string; select:(song:Song)=>void}) {
  const [rows,setRows]=useState<Choice[]>([]);
  const [search,setSearch]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function run(action:()=>Promise<void>) {
    setBusy(true);
    setMessage('');
    try { await action(); } catch(e) { setMessage(e instanceof Error ? e.message : 'Music service unavailable.'); }
    finally { setBusy(false); }
  }
  async function browse(shelf:Shelf, playlist?:string) {
    setRows([]);
    const songs=await browseSpotify(owner,shelf,search,playlist);
    setRows(songs);
    if (!songs.length) setMessage('No results.');
  }
  return <View style={{gap:6}}>
    <TextInput accessibilityLabel="Song or artist" placeholder="Song or artist" placeholderTextColor={colors.soft} style={journal.input} value={search} onChangeText={setSearch}/>
    <Action disabled={busy || !search.trim()} label="Search songs" onPress={()=>run(async()=>{
      setRows([]);
      const matches = await searchCatalog(search);
      setRows(matches);
      if (!matches.length) setMessage('No songs found.');
    })}/>
    {process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID && <>
      <Action disabled={busy} label="Connect Spotify" onPress={()=>run(async()=>{await connectSpotify(owner); await browse('Recent');})}/>
      <View style={journal.row}>{(['Recent','Saved','Playlists','Search'] as Shelf[]).map(s=><Action key={s} disabled={busy || (s==='Search' && !search.trim())} label={s==='Search' ? 'Search Spotify' : s} onPress={()=>run(()=>browse(s))}/>)}</View>
    </>}
    {process.env.EXPO_PUBLIC_APPLE_PICKER_URL && <Action disabled={busy} label="Connect Apple Music" onPress={()=>run(async()=>select(await pickApple()))}/>}
    {message ? <Text style={journal.note}>{message}</Text> : null}
    {rows.map((r,i)=><Pressable key={r.url+i} disabled={busy} style={{padding:8}} onPress={()=>r.playlist ? run(()=>browse('Playlists',r.playlist)) : (select(r),setRows([]))}><Text style={journal.text}>{r.title} <Text style={{color:colors.soft}}>{r.artist}</Text></Text></Pressable>)}
  </View>;
}
