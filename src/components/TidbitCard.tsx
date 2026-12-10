import type { ReactNode } from 'react';
import { Animated, View, Text, Image, Pressable, Linking, StyleSheet } from 'react-native';

import { router } from 'expo-router';
import { body, colors, hand, native, serif, shortDate, stillness, Tape, tints, useValue } from './Journal';
import { moodLabel } from '@/lib/moods';
import { embedUrl } from '@/lib/music-embed';
import SongPlayer from './SongPlayer';
import { provider, readSong } from '@/lib/music';
import type { ContentBlock, Tidbit } from '@/lib/tidbits';

const VISIBILITY_LABELS = {
  public: '',
  followers: '👥 followers only',
  private: '🔒 only me',
};

// Each tidbit is cut a little differently: its own corners, tape colour and backing sheet.
const corners = [
  { borderTopLeftRadius: 3, borderTopRightRadius: 16, borderBottomRightRadius: 4, borderBottomLeftRadius: 12 },
  { borderTopLeftRadius: 14, borderTopRightRadius: 4, borderBottomRightRadius: 13, borderBottomLeftRadius: 3 },
  { borderTopLeftRadius: 5, borderTopRightRadius: 11, borderBottomRightRadius: 18, borderBottomLeftRadius: 4 },
];

export default function TidbitCard({ tidbit, footer }: {
  tidbit: Tidbit;
  footer?: ReactNode;
  /** No longer drawn here: the action lives in Discussion's three-dot menu. Kept so older callers still compile. */
  onChangeVisibility?: () => void;
}) {
  const name = tidbit.author?.display_name || tidbit.author?.username || 'Unknown author';
  const n = Math.abs(tidbit.tidbit_id);
  const tint = tints[n % tints.length];
  const mood = tidbit.mood ? moodLabel(tidbit.mood) : '';

  return (
    <View style={styles.page}>
      <View aria-hidden style={[styles.backing, corners[(n + 1) % 3], { backgroundColor: tint, transform: [{ rotate: (n % 2 ? 1.2 : -1) + 'deg' }] }]} />
      <View style={[styles.card, corners[n % 3]]}>
        <View style={styles.header}>
          <Pressable disabled={tidbit.user_id < 1} accessibilityRole="link" onPress={()=>router.navigate({pathname:'/profile',params:{id:String(tidbit.user_id)}})}><Text style={styles.username}>{name}</Text></Pressable>
          <Text style={styles.date}>{shortDate(tidbit.tidbit_date)}</Text>
        </View>
        {(mood || VISIBILITY_LABELS[tidbit.visibility] || tidbit.category) ? (
          <View style={styles.meta}>
            {!!mood && <Text style={[styles.mood, { backgroundColor: tint }]}>{mood}</Text>}
            {tidbit.category && <Text style={styles.hand}>in {tidbit.category.category_name}</Text>}
            {!!VISIBILITY_LABELS[tidbit.visibility] && <Text style={styles.hand}>{VISIBILITY_LABELS[tidbit.visibility]}</Text>}
          </View>
        ) : null}

        {tidbit.prompt && <Text style={styles.prompt}>“{tidbit.prompt.prompt_text}”</Text>}
        {!!tidbit.title && <Text accessibilityRole="header" style={styles.title}>{tidbit.title}</Text>}

        {tidbit.content.map(function (block) {
          return <Block key={block.position} block={block} tilt={(block.position + n) % 2 ? -1.4 : 1.1} tape={tints[(n + block.position) % tints.length]} />;
        })}

        {/* Reactions, comments and the three-dot menu (the screen passes them in as "footer") */}
        {footer}
      </View>
    </View>
  );
}

// A photo in a Polaroid frame, taped down a little crooked. It straightens when you hover or touch it.
export function Polaroid({ uri, caption, tilt = -1.4, tape = colors.butter, children }: {
  uri: string; caption?: string | null; tilt?: number; tape?: string; children?: ReactNode;
}) {
  const lift = useValue(0);
  const to = (value: number) => () => {
    if (!stillness()) Animated.spring(lift, { toValue: value, useNativeDriver: native, friction: 6 }).start();
  };
  return (
    <Pressable focusable={false} accessible={false} onHoverIn={to(1)} onHoverOut={to(0)} onPressIn={to(1)} onPressOut={to(0)} style={styles.polaroidSlot}>
      <Animated.View style={[styles.polaroid, { transform: [
        { rotate: lift.interpolate({ inputRange: [0, 1], outputRange: [tilt + 'deg', '0deg'] }) },
        { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] }) },
      ] }]}>
        <Image source={{ uri }} accessibilityLabel={caption || 'Photo'} style={styles.photo} />
        {children ?? <Text style={styles.polaroidCaption}>{caption || ' '}</Text>}
        <Tape color={tape} tilt={-tilt * 3} />
      </Animated.View>
    </Pressable>
  );
}

// Draws one content block depending on its type
function Block({ block, tilt, tape }: { block: ContentBlock; tilt: number; tape: string }) {
  const type = block.content_type?.type_name;
  const url = block.media_url;

  if (type === 'text') {
    return <Text style={styles.text}>{block.body}</Text>;
  }

  if (type === 'photo') {
    return url ? <Polaroid uri={url} caption={block.body} tilt={tilt} tape={tape} />
      : <Text style={styles.caption}>Photo unavailable{block.body ? ' · ' + block.body : ''}</Text>;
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
        {song?.artwork && <Image source={{uri:song.artwork}} style={styles.artwork} />}
        {song && <Text style={styles.caption}>{provider(song.url)}{song.artist && ' · ' + song.artist}</Text>}
        <Text style={styles.linkTitle}>{type === 'song' ? '🎵' : '🔗'} {label}</Text>
      </Pressable>

      </View>
    );
  }

  if (type === 'rating') {
    return <Text style={styles.rating}><Text style={{ color: '#c99a1e' }}>★</Text> {block.body}</Text>;
  }

  return null;
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 16, marginVertical: 8, maxWidth: 672, width: '100%', alignSelf: 'center' },
  backing: { position: 'absolute', top: 3, bottom: -3, left: 20, right: 13, opacity: 0.55 },
  card: { backgroundColor: colors.paper, padding: 18, boxShadow: '0 1px 2px rgba(74,52,40,0.10)' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  username: { fontFamily: serif, fontWeight: '700', fontSize: 17, color: colors.ink },
  date: { fontFamily: hand, fontSize: 18, color: colors.soft },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 4 },
  mood: { fontFamily: hand, fontSize: 18, color: colors.ink, paddingHorizontal: 8, paddingVertical: 1, transform: [{ rotate: '-1.5deg' }] },
  hand: { fontFamily: hand, fontSize: 18, color: colors.soft },
  prompt: { fontFamily: serif, fontStyle: 'italic', fontSize: 16, lineHeight: 23, color: colors.soft, marginTop: 10 },
  title: { fontFamily: body, color: colors.ink, fontSize: 20, lineHeight: 27, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  text: { fontFamily: body, fontSize: 16, lineHeight: 25, color: colors.ink, marginVertical: 4 },
  polaroidSlot: { alignSelf: 'center', width: '90%', maxWidth: 420, marginTop: 20, marginBottom: 12, cursor: 'auto' },
  polaroid: { backgroundColor: '#fff', padding: 10, paddingBottom: 6, boxShadow: '1px 3px 8px rgba(74,52,40,0.22)' },
  photo: { width: '100%', aspectRatio: 1.15, backgroundColor: colors.line },
  polaroidCaption: { fontFamily: hand, fontSize: 20, lineHeight: 26, color: colors.ink, textAlign: 'center', paddingVertical: 8, minHeight: 42 },
  caption: { fontFamily: body, color: colors.soft, fontSize: 14, marginBottom: 4 },
  linkBox: {
    backgroundColor: 'rgba(207,196,228,0.3)', padding: 12, marginVertical: 8, gap: 2,
    borderLeftWidth: 3, borderLeftColor: colors.lavender, borderTopRightRadius: 12, borderBottomRightRadius: 3,
  },
  linkTitle: { fontFamily: body, fontSize: 16, lineHeight: 23, fontWeight: '600', color: colors.ink },
  artwork: { width: 64, height: 64, marginBottom: 6, transform: [{ rotate: '-2deg' }] },
  rating: { fontFamily: hand, fontSize: 20, color: colors.ink, marginVertical: 4 },
});
