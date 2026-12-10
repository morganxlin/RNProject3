import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Action, journal } from './Journal';
import { addComment, deleteTidbit, errorMessage, getDiscussion, react, removeComment, unreact } from '@/lib/tidbits';

export function Discussion({id,owner,viewer,reload}:{id:number;owner:number;viewer?:number;reload:()=>void}) {
  const [data,setData]=useState<Awaited<ReturnType<typeof getDiscussion>>>();
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [confirm,setConfirm]=useState<number|'post'>();
  async function run(action:()=>Promise<void>) {
    setError('');setBusy(true);
    try { await action(); } catch(e) { setError(errorMessage(e)); } finally {setBusy(false);}
  }
  async function refresh(){setData(await getDiscussion(id,viewer));}
  return <View style={{gap:8,marginTop:10}}>
    <View style={journal.row}>
      <Action disabled={busy} label={open?'Close discussion':'Reactions & comments'} onPress={()=>run(async()=>{
        if(!open) await refresh(); setOpen(!open);
      })}/>
      {owner===viewer && <Action label="Remove post" disabled={busy} onPress={()=>setConfirm('post')}/>}
    </View>
    {open && data && <>
      <Action label={(data.reacted?'♥':'♡')+' '+data.count+' reactions'} disabled={!viewer||busy} onPress={()=>run(async()=>{
        if(data.reacted) await unreact(id,viewer!); else await react(id); await refresh();
      })}/>
      {data.comments.map(c=><View key={c.comment_id}><Text style={{fontWeight:'700'}}>{c.author?.display_name || c.author?.username}</Text><Text>{c.body}</Text>
        {viewer===c.user_id && <Action label="Remove comment" disabled={busy} onPress={()=>setConfirm(c.comment_id)}/>}</View>)}
      {viewer ? <><TextInput style={journal.input} placeholder="Write a comment" maxLength={4000} value={draft} onChangeText={setDraft}/>
        <Action label="Add comment" disabled={busy||!draft.trim()} onPress={()=>run(async()=>{await addComment(id,draft.trim());setDraft('');await refresh();})}/></> : <Text>Sign in to react or comment.</Text>}
    </>}
    {confirm!==undefined && <View style={journal.row}><Text>Delete this {confirm==='post'?'post':'comment'}?</Text>
      <Action label="Cancel" disabled={busy} onPress={()=>setConfirm(undefined)}/><Action label="Delete" disabled={busy} onPress={()=>run(async()=>{
        if(confirm==='post'){await deleteTidbit(id);reload();}else{await removeComment(confirm,viewer!);await refresh();} setConfirm(undefined);
      })}/></View>}
    {!!error && <Text style={journal.error}>{error}</Text>}
  </View>;
}
