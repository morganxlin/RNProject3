import { View, Text, Image, Pressable, Linking, StyleSheet } from 'react-native';

import { router } from 'expo-router';
import { colors, serif } from './Journal';
import { moodLabel } from '@/lib/moods';
import { embedUrl } from '@/lib/music-embed';
import SongPlayer from './SongPlayer';
import { provider, readSong } from '@/lib/music';
import type { ContentBlock, Tidbit } from '@/lib/tidbits';
import type { ReactNode } from 'react';

const VISIBILITY_LABELS = {
  public: '🌍 Public',
  followers: '👥 Followers',
  private: '🔒 Private',
};

export default function TidbitCard({ tidbit, onChangeVisibility, footer }: {
  tidbit: Tidbit;
  onChangeVisibility?: () => void;
  footer?: ReactNode;
}) {
  const name = tidbit.author?.display_name || tidbit.author?.username || 'Unknown author';

  return (
    <View style={styles.card}>
      {/* Top row: name and date */}
      <View style={styles.header}>
        <Pressable disabled={tidbit.user_id < 1} accessibilityRole="button" onPress={()=>router.navigate({pathname:'/profile',params:{id:String(tidbit.user_id)}})}><Text style={styles.username}>{name}</Text></Pressable>
        <Text style={styles.date}>{tidbit.tidbit_date}</Text>
      </View>
      <Text style={styles.visibility}>
        {VISIBILITY_LABELS[tidbit.visibility]}
        {tidbit.mood ? '  ·  ' + moodLabel(tidbit.mood) : ''}
      </Text>

      {tidbit.category && <Text style={styles.caption}>{tidbit.category.category_name}</Text>}
      {tidbit.prompt && <Text style={styles.caption}>Prompt · {tidbit.prompt.prompt_text}</Text>}
      <Text style={styles.title}>{tidbit.title}</Text>

      {/* The content blocks */}
      {tidbit.content.map(function (block) {
        return <Block key={block.position} block={block} />;
      })}

      {/* Optional button to change visibility (only shown if the screen passes onChangeVisibility) */}
      {onChangeVisibility ? (
        <Pressable style={styles.smallButton} onPress={onChangeVisibility}>
          <Text style={styles.smallButtonText}>Change who can see this</Text>
        </Pressable>
      ) : null}

      {/* Angel's comments + reactions show up here (the feed passes them in as "footer") */}
      {footer}
    </View>
  );
}

// Draws one content block depending on its type
function Block({ block }: { block: ContentBlock }) {
  const type = block.content_type?.type_name;
  const url = block.media_url;

  if (type === 'text') {
    return <Text style={styles.text}>{block.body}</Text>;
  }

  if (type === 'photo') {
    return (
      <View>
        {url ? <Image source={{ uri: url }} style={styles.photo} /> : <Text style={styles.caption}>Photo unavailable</Text>}
        {block.body ? <Text style={styles.caption}>{block.body}</Text> : null}
      </View>
    );
  }

  if (type === 'song' || type === 'link') {
    const song = type === 'song' ? readSong(block.body, url || '') : null;
    const label = song?.title || block.body || url || (type === 'song' ? 'Song' : 'Link');
    const player = song && embedUrl(song.url);
    if (player) {
      return (
        <View style={styles.linkBox}>
          <Text style={styles.linkTitle}>{label}</Text>
          <Text style={styles.caption}>{[song.artist, provider(song.url)].filter(Boolean).join(' · ')}</Text>
          <SongPlayer key={player} src={player} />
        </View>
      );
    }
    const canOpen = url && /^https?:\/\//i.test(url);
    return (
      <View><Pressable style={styles.linkBox} disabled={!canOpen}
        onPress={() => { if (canOpen) void Linking.openURL(url).catch(() => {}); }}>
        {song?.artwork && <Image source={{uri:song.artwork}} style={{width:64,height:64}} />}
        {song && <Text>{provider(song.url)}{song.artist && ' · ' + song.artist}</Text>}
        <Text style={styles.linkTitle}>{type === 'song' ? '🎵' : '🔗'} {label}</Text>
      </Pressable>

      </View>
    );
  }

  if (type === 'rating') {
    return <Text style={styles.rating}>⭐ {block.body}</Text>;
  }

  return null;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paper,
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 12,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: colors.line,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  username: { fontWeight: 'bold', fontSize: 16 },
  date: { color: '#888' },
  visibility: { color: '#888', fontSize: 12, marginBottom: 6 },
  title: { fontFamily:serif, color:colors.ink, fontSize: 22, fontWeight: '600', marginBottom: 6 },
  text: { fontSize: 15, marginVertical: 4 },
  photo: { width: '100%', height: 250, borderRadius: 8, marginVertical: 4 },
  caption: { color: '#555', fontSize: 14, marginBottom: 4 },
  linkBox: { backgroundColor: '#f3f3f3', borderRadius: 8, padding: 10, marginVertical: 4 },
  linkTitle: { fontSize: 15, fontWeight: '600' },
  rating: { fontSize: 15, marginVertical: 4 },
  smallButton: { marginTop: 8 },
  smallButtonText: { color: '#3b6ef5' },
});
