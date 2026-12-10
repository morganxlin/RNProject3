import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { errorMessage,getCategories,savePick,weekOf,type Tidbit } from '@/lib/tidbits';
import { Action,colors,journal,Unfold } from './Journal';

export function WeeklyPick({post,viewer,changed}:{post:Tidbit;viewer:number;changed?:()=>void}){
  const [categories,setCategories]=useState<Awaited<ReturnType<typeof getCategories>>>();
  const [category,setCategory]=useState<number>();
  const [note,setNote]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Weekly favorite" accessibilityState={{expanded:!!categories}} disabled={busy}
      style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}} onPress={async()=>{
      if(categories){setCategories(undefined);return;}
      setBusy(true);setMessage('');
      try{const rows=await getCategories();setCategories(rows);setCategory(rows?.find(c=>c.category_name===post.category?.category_name)?.category_id);}
      catch(e){setMessage(errorMessage(e));}finally{setBusy(false);}
    }}><Text style={{fontSize:24,lineHeight:30,color:categories?'#c99a1e':colors.soft}}>{categories?'★':'☆'}</Text></Pressable>
    {categories && <Unfold style={{width:'100%',gap:6,paddingBottom:8}}><Text style={journal.note}>One pick per category for the week of {weekOf(post.tidbit_date)}. Saving replaces your previous pick.</Text>
      <View style={journal.row}>{categories.map(c=><Action key={c.category_id} quiet={category!==c.category_id} label={c.category_name} onPress={()=>setCategory(c.category_id)}/>)}</View>
      <TextInput value={note} style={journal.input} placeholder="Why this pick? (optional)" placeholderTextColor={colors.soft} maxLength={200} onChangeText={setNote}/>
      <Action label="Save weekly pick" disabled={!category||busy} onPress={async()=>{
        setBusy(true);try{await savePick(viewer,post,category!,note);setCategories(undefined);setNote('');changed?.();
          router.push({pathname:'/weekly-favorites',params:{week:weekOf(post.tidbit_date)}});}
        catch(e){setMessage(errorMessage(e));}finally{setBusy(false);}
      }}/></Unfold>}
    {!!message && <Text style={[journal.error,{width:'100%'}]}>{message}</Text>}
  </>;
}
