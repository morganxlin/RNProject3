import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { composerMoods, moodLabel } from '@/lib/moods';
import { MusicPicker } from '@/components/MusicPicker';
import { Action, body, colors, Doodle, Grain, hand, journal, serif, Sticker, Tape, Unfold } from '@/components/Journal';
import { Polaroid } from '@/components/TidbitCard';
import AuthScreen from '@/components/AuthScreen';
import { useSession } from '@/lib/auth';
import {
  createTidbit, getCategories, errorMessage, getMyProfile, removeUploadedPhotos, uploadTidbitPhoto,
  type NewBlock, type Visibility,
} from '@/lib/tidbits';
import { BottomTabInset } from '@/constants/theme';

type DraftBlock =
  | { type: 'text'; text: string }
  | { type: 'photo'; uri: string; mimeType?: string | null; caption: string }
  | { type: 'song'; url: string; title: string; artist: string; artwork?: string }
  | { type: 'link'; url: string; title: string };

export default function CreateTidbitScreen() {
  const session = useSession();
  if (session) return <Composer key={session.user.id} authId={session.user.id} />;

  return (
    <SafeAreaView style={journal.screen} edges={['top']}>
      <Grain />
      {session === undefined ? <ActivityIndicator size="large" /> : (
        <AuthScreen onCancel={() => router.navigate('/')} />
      )}
    </SafeAreaView>
  );
}

function Composer({ authId }: { authId: string }) {
  const {promptId,question}=useLocalSearchParams<{promptId?:string;question?:string}>();
  const [categories,setCategories]=useState<{category_id:number;category_name:string}[]>([]);
  const [category,setCategory]=useState<number>();

  const [mood,setMood]=useState('');
  const [title, setTitle] = useState('');
  const [blocks, setBlocks] = useState<DraftBlock[]>([]);
  const [visibility, setVisibilityChoice] = useState<Visibility>('private');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  useEffect(()=>{getCategories().then(rows=>setCategories(rows ?? [])).catch(e=>setError(errorMessage(e)));},[]);

  // ----- adding blocks -----

  function addTextBlock() {
    setBlocks((current) => [...current, { type: 'text', text: '' }]);
  }

  function addSongBlock() {
    setBlocks((current) => [...current, { type: 'song', url: '', title: '', artist: '' }]);
  }

  function addLinkBlock() {
    setBlocks((current) => [...current, { type: 'link', url: '', title: '' }]);
  }

  async function addPhotoBlock() {
    setError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        allowsMultipleSelection: true,
      });
      if (!result.canceled) {
        setBlocks((current) => [...current, ...result.assets.map(({ uri, mimeType }) => ({ type: 'photo' as const, uri, mimeType, caption: '' }))]);
      }
    } catch (error) {
      setError(errorMessage(error));
    }
  }

  // ----- editing / removing blocks -----

  function updateBlock(index: number, block: DraftBlock) {
    setBlocks((current) => current.map((item, i) => i === index ? block : item));
  }

  function removeBlock(index: number) {
    setBlocks((current) => current.filter((_, i) => i !== index));
  }

  async function post() {
    if (posting) return;
    setError('');
    if (!title.trim()) {
      setError('Give your tidbit a title.');
      return;
    }

    const filledBlocks = blocks.filter((block) => {
      if (block.type === 'text') return block.text.trim();
      if (block.type === 'photo') return block.uri;
      return block.url.trim();
    });
    if (!filledBlocks.length) {
      setError('Add at least one thing before posting.');
      return;
    }

    for (const block of filledBlocks) {
      if (block.type === 'link' || block.type === 'song') {
        try {
          const url = new URL(block.url.trim());
          if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error();
        } catch {
          setError('Enter a valid HTTP or HTTPS link.');
          return;
        }
      }
    }

    setPosting(true);
    const uploaded: string[] = [];
    let submitted = false;
    try {
      const profile = await getMyProfile();
      if (!profile) throw new Error('Your sign-in has no Tidbits profile. Contact the project owner.');
      const rows: NewBlock[] = [];
      for (const block of filledBlocks) {
        switch (block.type) {
          case 'text':
            rows.push({ type: 'text', body: block.text.trim() });
            break;
          case 'photo': {
            const url = await uploadTidbitPhoto(authId, block.uri, block.mimeType);
            uploaded.push(url);
            rows.push({ type: 'photo', body: block.caption.trim() || undefined, media_url: url });
            break;
          }
          case 'song':
            rows.push({ type: 'song', body: 'tidbits-song:' + JSON.stringify({ title: block.title.trim() || 'Song', artist: block.artist.trim(), artwork: block.artwork }), media_url: block.url.trim() });
            break;
          case 'link':
            rows.push({ type: 'link', body: block.title.trim() || undefined, media_url: block.url.trim() });
            break;
        }
      }
      submitted = true;
      await createTidbit({ title: title.trim(), blocks: rows, visibility, mood:mood || undefined, categoryId:category, promptId:Number(promptId)||undefined });
      router.setParams({promptId:'',question:''});
      setCategory(undefined);
      setTitle('');
      setMood('');
      setBlocks([]);
      setVisibilityChoice('private');
      router.navigate('/');
    } catch (error) {
      // A failed connection after submission can leave a committed post.
      if (!submitted) await removeUploadedPhotos(uploaded).catch(() => {});
      setError(errorMessage(error));
    } finally {
      setPosting(false);
    }
  }

  // ----- drawing the screen -----

  const choice = (selected: boolean, color: string, tilt: number) =>
    [styles.choice, selected && { backgroundColor: color, transform: [{ rotate: tilt + 'deg' }] }];
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <SafeAreaView style={journal.screen} edges={['top']}>
      <Grain />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, { paddingBottom: BottomTabInset + 48 }]}>
      <Text accessibilityRole="header" style={styles.heading}>New Tidbit</Text>
      <Text style={journal.note}>{today}</Text>

      {/* The tidbit itself: everything on it gets saved to the journal */}
      <View style={styles.sheet}>
        <View aria-hidden style={styles.backing} />
        <View style={styles.page}>
          <Tape color={colors.rose} tilt={-4} style={{ left: 28, alignSelf: 'flex-start' }} />
          <Doodle glyph="✿" color={colors.sage} size={24} tilt={18} style={{ position: 'absolute', right: 14, top: 10 }} />
          {!!promptId && <View style={{ marginBottom: 6 }}>
            <Text style={styles.prompt}>“{question}”</Text>
            <Action quiet label="Detach prompt" onPress={()=>router.setParams({promptId:'',question:''})}/>
          </View>}

          <TextInput
            style={styles.titleInput}
            placeholder="Title (required)"
            placeholderTextColor={colors.soft}
            accessibilityLabel="Title (required)"
            maxLength={120}
            value={title}
            onChangeText={setTitle}
          />

          {blocks.map(function (block, index) {
            return (
              <Unfold key={index} style={styles.block}>
                <View style={styles.blockHeader}>
                  <Text style={journal.note}>{block.type === 'text' ? 'words' : block.type}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + block.type} hitSlop={10} style={styles.remove} onPress={() => removeBlock(index)}>
                    <Text style={styles.removeText}>×</Text>
                  </Pressable>
                </View>

                {block.type === 'text' ? (
                  <TextInput
                    style={styles.words}
                    multiline
                    placeholder="What's on your mind?"
                    placeholderTextColor={colors.soft}
                    value={block.text}
                    onChangeText={(value) => updateBlock(index, { ...block, text: value })}
                  />
                ) : null}

                {block.type === 'photo' ? (
                  <Polaroid uri={block.uri} tilt={index % 2 ? 1.2 : -1.5} tape={index % 2 ? colors.lavender : colors.butter}>
                    <TextInput style={styles.captionInput} placeholder="Caption (optional)" placeholderTextColor={colors.soft}
                      value={block.caption} onChangeText={(value) => updateBlock(index, { ...block, caption: value })} />
                  </Polaroid>
                ) : null}

                {block.type === 'song' ? (
                  <View style={{ gap: 4 }}>
                    <MusicPicker owner={authId} select={song => updateBlock(index, { type: 'song', ...song })} />
                    <TextInput style={journal.input} placeholder="Song title" placeholderTextColor={colors.soft} value={block.title}
                      onChangeText={(value) => updateBlock(index, { ...block, title: value })} />
                    <TextInput style={journal.input} placeholder="Artist" placeholderTextColor={colors.soft} value={block.artist}
                      onChangeText={(value) => updateBlock(index, { ...block, artist: value })} />
                    <TextInput style={journal.input} placeholder="Spotify / Apple Music / YouTube link" placeholderTextColor={colors.soft}
                      autoCapitalize="none" value={block.url}
                      onChangeText={(value) => updateBlock(index, { ...block, url: value })} />
                  </View>
                ) : null}

                {block.type === 'link' ? (
                  <View style={{ gap: 4 }}>
                    <TextInput style={journal.input} placeholder="https://..." placeholderTextColor={colors.soft} autoCapitalize="none"
                      value={block.url} onChangeText={(value) => updateBlock(index, { ...block, url: value })} />
                    <TextInput style={journal.input} placeholder="Title (optional)" placeholderTextColor={colors.soft} value={block.title}
                      onChangeText={(value) => updateBlock(index, { ...block, title: value })} />
                  </View>
                ) : null}
              </Unfold>
            );
          })}

          {/* Things to paste onto the tidbit */}
          <Text style={[journal.note, { marginTop: 14 }]}>{blocks.length ? 'paste in something else' : 'paste something onto your tidbit'}</Text>
          <View style={styles.addRow}>
            <Sticker label="Add text" color={colors.butter} tilt={-2} onPress={addTextBlock}><Text style={styles.sticker}>✎ words</Text></Sticker>
            <Sticker label="Add photo" color={colors.rose} tilt={1.5} onPress={addPhotoBlock}><Text style={styles.sticker}>❏ photo</Text></Sticker>
            <Sticker label="Add song" color={colors.lavender} tilt={-1} onPress={addSongBlock}><Text style={styles.sticker}>♪ song</Text></Sticker>
            <Sticker label="Add link" color={colors.sage} tilt={2.5} onPress={addLinkBlock}><Text style={styles.sticker}>∞ link</Text></Sticker>
          </View>
        </View>
      </View>

      <Text style={styles.subheading}>Category</Text>
      <View style={styles.choices}>{categories.map(c=><Pressable key={c.category_id} accessibilityRole="button" accessibilityState={{selected:category===c.category_id}} style={choice(category===c.category_id,colors.sage,-1.5)} onPress={()=>setCategory(category===c.category_id?undefined:c.category_id)}><Text style={styles.choiceText}>{c.category_name}</Text></Pressable>)}</View>
      <Text style={styles.subheading}>Mood</Text>
      <View style={styles.choices}>{composerMoods.map(value=>{
        const label = moodLabel(value);
        return <Pressable key={value} accessibilityRole="button" accessibilityState={{selected:mood===value}} style={choice(mood===value,colors.butter,1.5)} onPress={()=>setMood(mood===value?'':value)}><Text style={styles.choiceText}>{label}</Text></Pressable>;
      })}</View>
      <Text style={styles.subheading}>Who can see this?</Text>
      <View style={styles.choices}>
        {([['private', '🔒 Just me'], ['followers', '👥 Followers'], ['public', '🌍 Public']] as const).map(([value, label]) => (
          <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: visibility === value }}
            style={choice(visibility === value, colors.lavender, -1.5)} onPress={() => setVisibilityChoice(value)}>
            <Text style={styles.choiceText}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <View style={styles.post}>
        <Sticker dark label="Post" tilt={-1.5} onPress={post} disabled={posting}>
          {posting ? <ActivityIndicator color={colors.paper} /> : <Text style={styles.postText}>Save to my journal</Text>}
        </Sticker>
      </View>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 18, maxWidth: 672, width: '100%', alignSelf: 'center' },
  heading: { fontFamily: body, fontSize: 24, fontWeight: '600', color: colors.ink },
  sheet: { marginTop: 22, marginBottom: 8 },
  backing: {
    position: 'absolute', top: 4, bottom: -4, left: 5, right: -3, backgroundColor: colors.lavender, opacity: 0.6,
    borderTopLeftRadius: 12, borderBottomRightRadius: 16, transform: [{ rotate: '1deg' }],
  },
  page: {
    backgroundColor: colors.paper, padding: 20, paddingTop: 26, boxShadow: '0 1px 2px rgba(74,52,40,0.10)',
    borderTopLeftRadius: 4, borderTopRightRadius: 18, borderBottomRightRadius: 5, borderBottomLeftRadius: 13,
  },
  prompt: { fontFamily: serif, fontStyle: 'italic', fontSize: 16, lineHeight: 23, color: colors.soft, paddingRight: 34 },
  titleInput: {
    fontFamily: body, fontSize: 20, fontWeight: '600', color: colors.ink, paddingVertical: 8, paddingRight: 34,
    borderBottomWidth: 1.5, borderColor: colors.line,
  },
  block: { marginTop: 16 },
  blockHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  remove: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontSize: 24, lineHeight: 26, color: colors.soft },
  words: {
    fontFamily: body, fontSize: 16, lineHeight: 25, color: colors.ink, minHeight: 100, padding: 12, textAlignVertical: 'top',
    backgroundColor: 'rgba(244,223,154,0.28)', borderLeftWidth: 2, borderLeftColor: colors.rose,
  },
  captionInput: { fontFamily: hand, fontSize: 20, color: colors.ink, textAlign: 'center', paddingVertical: 8, minHeight: 42 },
  addRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  sticker: { fontFamily: hand, fontSize: 20, color: colors.ink },
  subheading: { fontFamily: hand, fontSize: 20, color: colors.soft, marginTop: 22, marginBottom: 4 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, rowGap: 4 },
  choice: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12 },
  choiceText: { fontFamily: body, fontSize: 16, color: colors.ink },
  error: { ...journal.error, marginTop: 16 },
  post: { alignItems: 'flex-start', marginTop: 26 },
  postText: { fontFamily: hand, fontSize: 20, color: colors.paper, paddingHorizontal: 6 },
});
