// src/app/create.js  (the Create tab)
// Lets the user give a tidbit a title, build it out of blocks (text, photo, song, link),
// pick Public / Followers / Just me, and post it.
// Morgan's schema allows one tidbit per user per day.
//
// Needs: npx expo install expo-image-picker

import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, Image, ScrollView, Alert, ActivityIndicator, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { createTidbit } from '@/lib/tidbits';
import { BottomTabInset } from '@/constants/theme';

export default function CreateTidbitScreen() {
  const [title, setTitle] = useState('');
  const [blocks, setBlocks] = useState([]);
  const [visibility, setVisibilityChoice] = useState('private'); // 'public', 'followers', or 'private'
  const [posting, setPosting] = useState(false);

  // ----- adding blocks -----

  function addTextBlock() {
    setBlocks([...blocks, { type: 'text', text: '' }]);
  }

  function addSongBlock() {
    setBlocks([...blocks, { type: 'song', url: '', title: '', artist: '' }]);
  }

  function addLinkBlock() {
    setBlocks([...blocks, { type: 'link', url: '', title: '' }]);
  }

  async function addPhotoBlock() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo access to add a photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled) {
      setBlocks([...blocks, { type: 'photo', uri: result.assets[0].uri, caption: '' }]);
    }
  }

  // ----- editing / removing blocks -----

  // Changes one field (like "text" or "url") of the block at position "index"
  function updateBlock(index, field, value) {
    const newBlocks = [...blocks];
    const changedBlock = { ...newBlocks[index] };
    changedBlock[field] = value;
    newBlocks[index] = changedBlock;
    setBlocks(newBlocks);
  }

  function removeBlock(index) {
    const newBlocks = blocks.filter((block, i) => i !== index);
    setBlocks(newBlocks);
  }

  // ----- posting -----

  function blockIsEmpty(block) {
    if (block.type === 'text') return block.text.trim() === '';
    if (block.type === 'photo') return !block.uri;
    return block.url.trim() === ''; // song or link
  }

  async function post() {
    if (title.trim() === '') {
      Alert.alert('Missing title', 'Give your tidbit a title.');
      return;
    }
    const filledBlocks = blocks.filter((block) => !blockIsEmpty(block));
    if (filledBlocks.length === 0) {
      Alert.alert('Empty tidbit', 'Add at least one thing before posting.');
      return;
    }

    setPosting(true);
    try {
      await createTidbit(title.trim(), filledBlocks, visibility);
      setTitle('');
      setBlocks([]);
      setVisibilityChoice('private');
      Alert.alert('Posted!');
      router.navigate('/'); // go to the Home tab
    } catch (error) {
      Alert.alert('Could not post', error.message);
    }
    setPosting(false);
  }

  // ----- drawing the screen -----

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: BottomTabInset + 40 }}>
      <Text style={styles.heading}>New Tidbit</Text>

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
                onChangeText={(value) => updateBlock(index, 'text', value)}
              />
            ) : null}

            {block.type === 'photo' ? (
              <View>
                <Image source={{ uri: block.uri }} style={styles.photo} />
                <TextInput style={[styles.input, { marginTop: 6 }]} placeholder="Caption (optional)"
                  value={block.caption} onChangeText={(value) => updateBlock(index, 'caption', value)} />
              </View>
            ) : null}

            {block.type === 'song' ? (
              <View>
                <TextInput style={styles.input} placeholder="Song title" value={block.title}
                  onChangeText={(value) => updateBlock(index, 'title', value)} />
                <TextInput style={styles.input} placeholder="Artist" value={block.artist}
                  onChangeText={(value) => updateBlock(index, 'artist', value)} />
                <TextInput style={styles.input} placeholder="Spotify / Apple Music / YouTube link"
                  autoCapitalize="none" value={block.url}
                  onChangeText={(value) => updateBlock(index, 'url', value)} />
              </View>
            ) : null}

            {block.type === 'link' ? (
              <View>
                <TextInput style={styles.input} placeholder="https://..." autoCapitalize="none"
                  value={block.url} onChangeText={(value) => updateBlock(index, 'url', value)} />
                <TextInput style={styles.input} placeholder="Title (optional)" value={block.title}
                  onChangeText={(value) => updateBlock(index, 'title', value)} />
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

      <Pressable style={styles.postButton} onPress={post} disabled={posting}>
        {posting ? <ActivityIndicator color="white" /> : <Text style={styles.postText}>Post</Text>}
      </Pressable>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fafafa', padding: 12 },
  heading: { fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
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
    backgroundColor: '#3b6ef5', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 20,
  },
  postText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});
