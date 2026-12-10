// src/app/index.js  (the Home tab)
// Shows the home feed: my tidbits + public tidbits + followers-only tidbits from people I follow.
// Pull down to refresh.

import { useState, useEffect } from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import TidbitCard from '@/components/TidbitCard';
import { getHomeFeed, setVisibility } from '@/lib/tidbits';
import { BottomTabInset } from '@/constants/theme';

// true = show sample tidbits (copied from Morgan's sample data) instead of the real database
// TODO(plug-in): set to false once Supabase + login are connected
const USE_SAMPLE_DATA = true;

// public -> followers -> private -> public ...
function nextVisibility(current) {
  if (current === 'public') return 'followers';
  if (current === 'followers') return 'private';
  return 'public';
}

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

  async function changeVisibility(tidbit) {
    const newVisibility = nextVisibility(tidbit.visibility);

    // Sample mode: just change it on screen so the demo works
    if (USE_SAMPLE_DATA) {
      const updated = tidbits.map(function (t) {
        if (t.tidbit_id === tidbit.tidbit_id) {
          return { ...t, visibility: newVisibility };
        }
        return t;
      });
      setTidbits(updated);
      return;
    }

    try {
      await setVisibility(tidbit.tidbit_id, newVisibility);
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
        keyExtractor={(item) => String(item.tidbit_id)}
        renderItem={function ({ item }) {
          // TODO(plug-in): only show the visibility button on MY OWN tidbits.
          // Once login works, compare item.user_id to getMyUserId() from '@/lib/tidbits'.
          return (
            <TidbitCard
              tidbit={item}
              onChangeVisibility={() => changeVisibility(item)}
              footer={null} // TODO(plug-in): Angel's comments/reactions component goes here
            />
          );
        }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListEmptyComponent={
          <Text style={styles.empty}>No tidbits yet. Post one or follow some friends!</Text>
        }
        contentContainerStyle={{ paddingBottom: BottomTabInset + 16 }}
      />
    </SafeAreaView>
  );
}

// Sample tidbits from Morgan's platforms_db.sql, shaped exactly like what getHomeFeed() returns
const SAMPLE_TIDBITS = [
  {
    tidbit_id: 5, user_id: 1, title: 'Rainy afternoon in', tidbit_date: '2026-12-02',
    visibility: 'followers', mood: 'cozy',
    users: { username: 'morgan', display_name: 'Morgan Lin' },
    content: [
      { position: 1, content_type: { type_name: 'photo' }, body: 'Rain on the window, blanket on the couch.',
        media_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Raindrops_on_car_window_in_evening_sun.jpg/960px-Raindrops_on_car_window_in_evening_sun.jpg' },
    ],
  },
  {
    tidbit_id: 4, user_id: 1, title: "Grandma's dumplings", tidbit_date: '2026-12-01',
    visibility: 'public', mood: 'nostalgic',
    users: { username: 'morgan', display_name: 'Morgan Lin' },
    content: [
      { position: 1, content_type: { type_name: 'photo' }, body: null,
        media_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Chinese_dumplings_%28Jiaozi%29_%282196005904%29.jpg/960px-Chinese_dumplings_%28Jiaozi%29_%282196005904%29.jpg' },
      { position: 2, content_type: { type_name: 'text' }, body: 'Pork and chive, folded the way she taught me.', media_url: null },
      { position: 3, content_type: { type_name: 'rating' }, body: '10/10', media_url: null },
    ],
  },
  {
    tidbit_id: 9, user_id: 3, title: '', tidbit_date: '2026-11-29',
    visibility: 'public', mood: 'Tired',
    users: { username: 'Angel', display_name: 'Angel Hernandez' },
    content: [
      { position: 1, content_type: { type_name: 'photo' }, body: 'It is gonna be fun having to relearn all of this',
        media_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/NYC_subway-4D.svg/960px-NYC_subway-4D.svg.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail' },
    ],
  },
  {
    tidbit_id: 6, user_id: 2, title: 'Found this at a record store', tidbit_date: '2026-11-26',
    visibility: 'public', mood: 'excited',
    users: { username: 'DT', display_name: 'Derry Thompson' },
    content: [
      { position: 1, content_type: { type_name: 'song' }, body: 'Here Comes the Sun - The Beatles',
        media_url: 'https://embed.music.apple.com/us/album/here-comes-the-sun/1441164426?i=1441164589' },
      { position: 2, content_type: { type_name: 'text' }, body: 'Vinyl find of the year.', media_url: null },
    ],
  },

  {
    tidbit_id: 6, user_id: 2, title: 'NBA game', tidbit_date: '2026-12-08',
    visibility: 'public', mood: 'Angry',
    users: { username: 'DT', display_name: 'Derry Thompson' },
    content: [
      { position: 1, content_type: { type_name: 'Photo' }, body: 'Knicks vs Bucks',
        media_url: 'https://imgs.search.brave.com/N17Wc0UmKrchF8p8mBZacwt1LhXlz_YpN1hLrPKtk0g/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9zLnlp/bWcuY29tL2xvL215/c3RlcmlvL2FwaS9k/YjcyZDUxNTk0NjRk/ZDU5MGY3NDM0MzFm/MzdkZjU4MmVlZTZj/ZjI1MjY1MTQ0MGQy/Nzc0ZWU4NWNlN2Mw/MTgzL2xpZ2h0eWVh/cl9uZXR3b3JrYXBp/L3Jlc2l6ZWZpbGxf/dzEwMjRfaDY4Mjtx/dWFsaXR5XzgwO2Zv/cm1hdF93ZWJwL2h0/dHBzOi8vbWVkaWEu/emVuZnMuY29tL2Vu/L255X3Bvc3Rfc3Bv/cnRzX2FydGljbGVz/XzM4OS9jNjdiMGNh/Nzg3ZTIyZDk5NzM4/MmU3MTI5YzkzZmFj/MS5qcGc' },
      { position: 2, content_type: { type_name: 'text' }, body: 'The New york Knicks Lost.' },
    ],
  }  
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
