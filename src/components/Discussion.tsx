import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Action, body, colors, hand, journal, native, serif, stillness, Unfold, useValue } from './Journal';
import { addComment, deleteTidbit, errorMessage, getDiscussion, react, removeComment, unreact } from '@/lib/tidbits';

// The strip under a tidbit: heart, comments, weekly-favorite star and the three-dot menu.
export function Discussion({id,owner,viewer,reload,star,onChangeVisibility}:{
  id:number;owner:number;viewer?:number;reload:()=>void;star?:ReactNode;onChangeVisibility?:()=>void;
}) {
  const [data,setData]=useState<Awaited<ReturnType<typeof getDiscussion>>>();
  const [open,setOpen]=useState(false);
  const [menu,setMenu]=useState<number|'post'>();
  const [draft,setDraft]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [confirm,setConfirm]=useState<number|'post'>();
  const input=useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(()=>{
    let active=true;
    getDiscussion(id,viewer).then(d=>{if(active)setData(d);}).catch(e=>{if(active)setError(errorMessage(e));});
    return ()=>{active=false;};
  },[id,viewer]);

  async function run(action:()=>Promise<void>) {
    setError('');setBusy(true);
    try { await action(); } catch(e) { setError(errorMessage(e)); } finally {setBusy(false);}
  }
  async function refresh(){setData(await getDiscussion(id,viewer));}
  const guest=()=>setError('Sign in to react or comment.');
  const send=()=>run(async()=>{await addComment(id,draft.trim());setDraft('');setOpen(true);await refresh();});

  const comments=data?.comments ?? [];
  const shown=open ? comments : comments.slice(0,1);
  const mine=owner===viewer;

  return <View style={styles.strip}>
    <View style={styles.icons}>
      <Heart on={!!data?.reacted} count={data?.count ?? 0} disabled={busy||!data} onPress={()=>viewer ? run(async()=>{
        if(data!.reacted) await unreact(id,viewer); else await react(id); await refresh();
      }) : guest()}/>
      <Pressable accessibilityRole="button" accessibilityLabel={`Write a comment, ${comments.length} so far`} style={styles.icon}
        onPress={()=>{if(viewer){setOpen(true);input.current?.focus();}else guest();}}>
        <Text style={styles.glyph}>{'✎\uFE0E'}</Text>{comments.length>0 && <Text style={styles.count}>{comments.length}</Text>}
      </Pressable>
      {star}
      {mine && <Pressable accessibilityRole="button" accessibilityLabel="More options" accessibilityState={{expanded:menu==='post'}}
        style={[styles.icon,{marginLeft:'auto'}]} onPress={()=>setMenu(menu==='post'?undefined:'post')}><Text style={styles.glyph}>⋯</Text></Pressable>}
    </View>

    {menu==='post' && <Unfold style={styles.menu}>
      {onChangeVisibility && <Action label="Change who can see this" disabled={busy} onPress={()=>{setMenu(undefined);onChangeVisibility();}}/>}
      <Action label="Delete post" disabled={busy} onPress={()=>{setMenu(undefined);setConfirm('post');}}/>
    </Unfold>}

    {shown.map(c=><View key={c.comment_id}>
      <View style={styles.comment}>
        <Text style={[journal.text,{flex:1}]}><Text style={styles.author}>{c.author?.display_name || c.author?.username}</Text>  {c.body}</Text>
        {viewer===c.user_id && <Pressable accessibilityRole="button" accessibilityLabel="Comment options" accessibilityState={{expanded:menu===c.comment_id}}
          style={styles.icon} onPress={()=>setMenu(menu===c.comment_id?undefined:c.comment_id)}><Text style={styles.glyph}>⋯</Text></Pressable>}
      </View>
      {menu===c.comment_id && <Unfold style={styles.menu}><Action label="Delete comment" disabled={busy} onPress={()=>{setMenu(undefined);setConfirm(c.comment_id);}}/></Unfold>}
    </View>)}
    {comments.length>1 && <Action quiet label={open?'Hide comments':`See all ${comments.length} comments`} onPress={()=>setOpen(!open)}/>}

    {!!viewer && <View style={styles.compose}>
      <TextInput ref={input} style={styles.input} placeholder="Write a comment…" placeholderTextColor={colors.soft} accessibilityLabel="Write a comment"
        maxLength={4000} value={draft} onChangeText={setDraft} returnKeyType="send" editable={!busy}
        onSubmitEditing={()=>{if(draft.trim())void send();}}/>
      {!!draft.trim() && <Action label="Add comment" disabled={busy} onPress={send}/>}
    </View>}

    {confirm!==undefined && <Unfold style={[journal.row,styles.menu]}><Text style={journal.text}>Delete this {confirm==='post'?'post':'comment'}?</Text>
      <Action label="Cancel" disabled={busy} onPress={()=>setConfirm(undefined)}/><Action label="Delete" disabled={busy} onPress={()=>run(async()=>{
        if(confirm==='post'){await deleteTidbit(id);reload();}else{await removeComment(confirm,viewer!);await refresh();} setConfirm(undefined);
      })}/></Unfold>}
    {!!error && <Text accessibilityRole="alert" style={journal.error}>{error}</Text>}
  </View>;
}

// The heart pops and lets a smaller one float away when you react.
function Heart({on,count,onPress,disabled}:{on:boolean;count:number;onPress:()=>void;disabled:boolean}) {
  const pop=useValue(0);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${on?'Remove your reaction':'React'}, ${count} ${count===1?'reaction':'reactions'}`}
    accessibilityState={{selected:on}} disabled={disabled} style={styles.icon} onPress={()=>{
      if(!on && !stillness()){pop.setValue(0);Animated.timing(pop,{toValue:1,duration:600,useNativeDriver:native}).start();}
      onPress();
    }}>
    <Animated.Text style={[styles.glyph,on && {color:colors.accent},{transform:[
      {scale:pop.interpolate({inputRange:[0,0.3,0.6,1],outputRange:[1,1.5,0.9,1]})},
      {rotate:pop.interpolate({inputRange:[0,0.3,1],outputRange:['0deg','-16deg','0deg']})},
    ]}]}>{on?'♥\uFE0E':'♡'}</Animated.Text>
    <Animated.Text aria-hidden style={[styles.floating,{
      opacity:pop.interpolate({inputRange:[0,0.15,0.7,1],outputRange:[0,1,0.6,0]}),
      transform:[{translateY:pop.interpolate({inputRange:[0,1],outputRange:[0,-34]})},{rotate:'14deg'}],
    }]}>{'♥\uFE0E'}</Animated.Text>
    {count>0 && <Text style={styles.count}>{count}</Text>}
  </Pressable>;
}

const styles=StyleSheet.create({
  strip:{marginTop:10,gap:4},
  icons:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',columnGap:6,marginLeft:-8},
  icon:{minWidth:44,minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4},
  glyph:{fontSize:24,lineHeight:30,color:colors.soft},
  floating:{position:'absolute',left:14,top:0,fontSize:15,color:colors.rose},
  count:{fontFamily:hand,fontSize:18,color:colors.soft},
  menu:{alignSelf:'flex-start',backgroundColor:colors.background,paddingHorizontal:14,paddingVertical:4,borderTopLeftRadius:2,borderTopRightRadius:12,borderBottomRightRadius:3,borderBottomLeftRadius:9},
  comment:{flexDirection:'row',alignItems:'flex-start',gap:6},
  author:{fontFamily:serif,fontWeight:'700'},
  compose:{flexDirection:'row',alignItems:'center',gap:12},
  input:{flex:1,minHeight:40,fontFamily:body,fontSize:16,color:colors.ink,borderBottomWidth:1,borderColor:colors.line,paddingVertical:6},
});
