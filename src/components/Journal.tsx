import { Platform, Pressable, StyleSheet, Text } from 'react-native';

export const colors = { background:'#faf5ec', paper:'#fffdf8', ink:'#322937', accent:'#665190', lavender:'#e6ddf5', line:'#e5dcca' };
export const serif = Platform.select({ ios:'Georgia', android:'serif', default:'Georgia, serif' });
export const journal = StyleSheet.create({
  screen:{flex:1,backgroundColor:colors.background},
  heading:{fontFamily:serif,fontSize:32,fontWeight:'600',color:colors.ink},
  panel:{backgroundColor:colors.paper,borderColor:colors.line,borderWidth:1,borderRadius:16,padding:16,gap:10,margin:12},
  row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},
  input:{backgroundColor:colors.paper,borderColor:colors.line,borderWidth:1,borderRadius:10,padding:10,color:colors.ink},
  chip:{backgroundColor:colors.lavender,borderRadius:20,paddingHorizontal:14,minHeight:40,justifyContent:'center'},
  error:{color:'#9a3041'},
});
export function Action({label,onPress,disabled=false}:{label:string;onPress:()=>void;disabled?:boolean}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[journal.chip,{opacity:disabled?0.55:1}]}><Text style={{color:colors.ink,fontWeight:'600'}}>{label}</Text></Pressable>;
}
