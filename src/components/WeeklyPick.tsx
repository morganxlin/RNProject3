import { router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { errorMessage,getCategories,savePick,weekOf,type Tidbit } from '@/lib/tidbits';
import { Action,journal } from './Journal';

export function WeeklyPick({post,viewer,changed}:{post:Tidbit;viewer:number;changed?:()=>void}){
  const [categories,setCategories]=useState<Awaited<ReturnType<typeof getCategories>>>();
  const [category,setCategory]=useState<number>();
  const [note,setNote]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  return <View style={{gap:6}}>
    <Action label={categories?'Cancel':'☆ Weekly favorite'} disabled={busy} onPress={async()=>{
      if(categories){setCategories(undefined);return;}
      setBusy(true);setMessage('');
      try{const rows=await getCategories();setCategories(rows);setCategory(rows?.find(c=>c.category_name===post.category?.category_name)?.category_id);}
      catch(e){setMessage(errorMessage(e));}finally{setBusy(false);}
    }}/>
    {categories && <><Text>One pick per category for the week of {weekOf(post.tidbit_date)}. Saving replaces your previous pick.</Text>
      <View style={journal.row}>{categories.map(c=><Action key={c.category_id} label={(category===c.category_id?'✓ ':'')+c.category_name} onPress={()=>setCategory(c.category_id)}/>)}</View>
      <TextInput value={note} style={journal.input} placeholder="Why this pick? (optional)" maxLength={200} onChangeText={setNote}/>
      <Action label="Save weekly pick" disabled={!category||busy} onPress={async()=>{
        setBusy(true);try{await savePick(viewer,post,category!,note);setCategories(undefined);setNote('');changed?.();
          router.push({pathname:'/weekly-favorites',params:{week:weekOf(post.tidbit_date)}});}
        catch(e){setMessage(errorMessage(e));}finally{setBusy(false);}
      }}/></>}
    {!!message && <Text>{message}</Text>}
  </View>;
}
