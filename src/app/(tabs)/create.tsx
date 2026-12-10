import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, Pressable, Image, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { composerMoods, moodLabel } from '@/lib/moods';
import { MusicPicker } from '@/components/MusicPicker';
import { Action, colors, journal, serif } from '@/components/Journal';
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
    <SafeAreaView style={styles.screen} edges={['top']}>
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

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: BottomTabInset + 40 }}>
      <Text style={styles.heading}>New Tidbit</Text>
      {!!promptId && <View style={journal.panel}><Text>{question}</Text><Action label="Detach prompt" onPress={()=>router.setParams({promptId:'',question:''})}/></View>}

      <TextInput
        style={[styles.input, styles.titleInput]}
        placeholder="Title (required)"
        maxLength={120}
        value={title}
        onChangeText={setTitle}
      />

      {blocks.map(function (block, index) {
        return (
          <View key={index} style={styles.blockBox}>
            <View style={styles.blockHeader}>
              <Text style={styles.blockLabel}>{block.type.toUpperCase()}</Text>
              <Pressable onPress={() => removeBlock(index)}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>

            {block.type === 'text' ? (
              <TextInput
                style={[styles.input, { minHeight: 80 }]}
                multiline
                placeholder="What's on your mind?"
                value={block.text}
                onChangeText={(value) => updateBlock(index, { ...block, text: value })}
              />
            ) : null}

            {block.type === 'photo' ? (
              <View>
                <Image source={{ uri: block.uri }} style={styles.photo} />
                <TextInput style={[styles.input, { marginTop: 6 }]} placeholder="Caption (optional)"
                  value={block.caption} onChangeText={(value) => updateBlock(index, { ...block, caption: value })} />
              </View>
            ) : null}

            {block.type === 'song' ? (
              <View>
                <MusicPicker owner={authId} select={song => updateBlock(index, { type: 'song', ...song })} />
                <TextInput style={styles.input} placeholder="Song title" value={block.title}
                  onChangeText={(value) => updateBlock(index, { ...block, title: value })} />
                <TextInput style={styles.input} placeholder="Artist" value={block.artist}
                  onChangeText={(value) => updateBlock(index, { ...block, artist: value })} />
                <TextInput style={styles.input} placeholder="Spotify / Apple Music / YouTube link"
                  autoCapitalize="none" value={block.url}
                  onChangeText={(value) => updateBlock(index, { ...block, url: value })} />
              </View>
            ) : null}

            {block.type === 'link' ? (
              <View>
                <TextInput style={styles.input} placeholder="https://..." autoCapitalize="none"
                  value={block.url} onChangeText={(value) => updateBlock(index, { ...block, url: value })} />
                <TextInput style={styles.input} placeholder="Title (optional)" value={block.title}
                  onChangeText={(value) => updateBlock(index, { ...block, title: value })} />
              </View>
            ) : null}
          </View>
        );
      })}

      {/* Buttons to add blocks */}
      <View style={styles.addRow}>
        <Pressable style={styles.addButton} onPress={addTextBlock}><Text>✏️ Text</Text></Pressable>
        <Pressable style={styles.addButton} onPress={addPhotoBlock}><Text>📷 Photo</Text></Pressable>
        <Pressable style={styles.addButton} onPress={addSongBlock}><Text>🎵 Song</Text></Pressable>
        <Pressable style={styles.addButton} onPress={addLinkBlock}><Text>🔗 Link</Text></Pressable>
      </View>

      {/* Private / Friends toggle */}
      <Text style={styles.subheading}>Category</Text>
      <View style={journal.row}>{categories.map(c=><Pressable key={c.category_id} accessibilityRole="button" accessibilityState={{selected:category===c.category_id}} style={[styles.choice,category===c.category_id && styles.choiceSelected]} onPress={()=>setCategory(category===c.category_id?undefined:c.category_id)}><Text>{c.category_name}</Text></Pressable>)}</View>
      <Text style={styles.subheading}>Mood</Text>
      <View style={journal.row}>{composerMoods.map(value=>{
        const label = moodLabel(value);
        return <Pressable key={value} accessibilityRole="button" accessibilityState={{selected:mood===value}} style={[styles.choice,mood===value && styles.choiceSelected]} onPress={()=>setMood(mood===value?'':value)}><Text>{label}</Text></Pressable>;
      })}</View>
      <Text style={styles.subheading}>Who can see this?</Text>
      <View style={styles.addRow}>
        <Pressable
          style={[styles.choice, visibility === 'private' ? styles.choiceSelected : null]}
          onPress={() => setVisibilityChoice('private')}
        >
          <Text>🔒 Just me</Text>
        </Pressable>
        <Pressable
          style={[styles.choice, visibility === 'followers' ? styles.choiceSelected : null]}
          onPress={() => setVisibilityChoice('followers')}
        >
          <Text>👥 Followers</Text>
        </Pressable>
        <Pressable
          style={[styles.choice, visibility === 'public' ? styles.choiceSelected : null]}
          onPress={() => setVisibilityChoice('public')}
        >
          <Text>🌍 Public</Text>
        </Pressable>
      </View>

      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.postButton} onPress={post} disabled={posting}>
        {posting ? <ActivityIndicator color="white" /> : <Text style={styles.postText}>Post</Text>}
      </Pressable>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: 12 },
  heading: { fontFamily:serif, fontSize: 30, fontWeight: 'bold', marginBottom: 12 },
  titleInput: { fontSize: 18, marginBottom: 12 },
  subheading: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 4 },
  blockBox: {
    backgroundColor: 'white', borderRadius: 10, padding: 10, marginBottom: 10,
    borderWidth: 1, borderColor: '#e5e5e5',
  },
  blockHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  blockLabel: { fontSize: 12, color: '#888', fontWeight: 'bold' },
  remove: { color: 'red' },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 8, marginBottom: 6,
    backgroundColor: 'white',
  },
  photo: { width: '100%', height: 200, borderRadius: 8 },
  addRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  addButton: { backgroundColor: '#eee', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20 },
  choice: {
    paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20,
    borderWidth: 1, borderColor: '#ccc',
  },
  choiceSelected: { backgroundColor: '#dfe7fd', borderColor: '#3b6ef5' },
  postButton: {
    backgroundColor: colors.ink, padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 20,
  },
  error: { color: '#b00020', marginTop: 12 },
  postText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});
