// src/app/index.js  (the Home tab)
// Shows the home feed: your tidbits + friends' shared tidbits, newest first.
// Pull down to refresh.

import { useState, useEffect } from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import TidbitCard from '@/components/TidbitCard';
import { getHomeFeed, setVisibility } from '@/lib/tidbits';
import { BottomTabInset } from '@/constants/theme';

// Set this to true to see the screen with fake tidbits
// BEFORE the database / login is ready. Set back to false when it is.
const USE_SAMPLE_DATA = true;

export default function HomeFeedScreen() {
  const [tidbits, setTidbits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function loadFeed() {
    setErrorMessage('');
    try {
      if (USE_SAMPLE_DATA) {
        setTidbits(SAMPLE_TIDBITS);
      } else {
        const data = await getHomeFeed();
        setTidbits(data);
      }
    } catch (error) {
      setErrorMessage(error.message);
    }
    setLoading(false);
    setRefreshing(false);
  }

  // Load the feed once when the screen first opens
  useEffect(function () {
    loadFeed();
  }, []);

  function onRefresh() {
    setRefreshing(true);
    loadFeed();
  }

  async function toggleVisibility(tidbit) {
    let newVisibility = 'private';
    if (tidbit.visibility === 'private') {
      newVisibility = 'friends';
    }
    try {
      await setVisibility(tidbit.id, newVisibility);
      loadFeed();
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Pressable style={styles.newButton} onPress={() => router.navigate('/create')}>
        <Text style={styles.newButtonText}>+ New Tidbit</Text>
      </Pressable>

      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <FlatList
        data={tidbits}
        keyExtractor={(item) => String(item.id)}
        renderItem={function ({ item }) {
          // TODO(plug-in): only show the private/friends toggle on YOUR OWN tidbits.
          // Once Morgan's login is ready, compare item.user_id to the logged-in user's id.
          return (
            <TidbitCard
              tidbit={item}
              onToggleVisibility={() => toggleVisibility(item)}
              footer={null} // TODO(plug-in): Angel's comments/reactions component goes here
            />
          );
        }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListEmptyComponent={
          <Text style={styles.empty}>No tidbits yet. Post one or follow some friends!</Text>
        }
        contentContainerStyle = {{ paddingBottom: BottomTabInset + 16}}
      />
    </SafeAreaView>
  );
}

// Fake data shaped exactly like what getHomeFeed() returns
const SAMPLE_TIDBITS = [
  {
    id: 1,
    visibility: 'friends',
    created_at: '2026-12-01T15:00:00Z',
    profiles: { username: 'morgan' },
    content_blocks: [
      { id: 1, block_type: 'text', text_body: 'Finally finished my problem set 😮‍💨' },
      { id: 2, block_type: 'song', url: 'https://open.spotify.com', title: 'Song I have on repeat', artist: 'Some Band' },
    ],
  },
  {
    id: 2,
    visibility: 'private',
    created_at: '2026-11-30T20:00:00Z',
    profiles: { username: 'jaden' },
    content_blocks: [
      { id: 3, block_type: 'text', text_body: 'Note to self: start the project earlier next time' },
      { id: 4, block_type: 'link', url: 'https://supabase.com/docs', title: 'Supabase docs' },
    ],
  },
];

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fafafa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  newButton: {
    backgroundColor: '#3b6ef5',
    margin: 12,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  newButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  error: { color: 'red', marginHorizontal: 12 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
});
