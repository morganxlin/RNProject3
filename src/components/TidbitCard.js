// src/components/TidbitCard.js
// Shows ONE tidbit: who posted it, when, its title, and all of its content blocks in order.
// Uses Morgan's schema (tidbit + users + content + content_type).
// Derry can restyle everything in the "styles" section at the bottom.

import { View, Text, Image, Pressable, Linking, StyleSheet } from 'react-native';

const VISIBILITY_LABELS = {
  public: '🌍 Public',
  followers: '👥 Followers',
  private: '🔒 Private',
};

export default function TidbitCard(props) {
  const tidbit = props.tidbit;

  let name = 'Me';
  if (tidbit.users) {
    name = tidbit.users.display_name || tidbit.users.username;
  }

  let blocks = tidbit.content;
  if (!blocks) {
    blocks = [];
  }

  return (
    <View style={styles.card}>
      {/* Top row: name and date */}
      <View style={styles.header}>
        <Text style={styles.username}>{name}</Text>
        <Text style={styles.date}>{tidbit.tidbit_date}</Text>
      </View>
      <Text style={styles.visibility}>
        {VISIBILITY_LABELS[tidbit.visibility]}
        {tidbit.mood ? '  ·  feeling ' + tidbit.mood : ''}
      </Text>

      <Text style={styles.title}>{tidbit.title}</Text>

      {/* The content blocks */}
      {blocks.map(function (block) {
        return <Block key={block.position} block={block} />;
      })}

      {/* Optional button to change visibility (only shown if the screen passes onChangeVisibility) */}
      {props.onChangeVisibility ? (
        <Pressable style={styles.smallButton} onPress={props.onChangeVisibility}>
          <Text style={styles.smallButtonText}>Change who can see this</Text>
        </Pressable>
      ) : null}

      {/* Angel's comments + reactions show up here (the feed passes them in as "footer") */}
      {props.footer}
    </View>
  );
}

// Draws one content block depending on its type
function Block(props) {
  const block = props.block;

  let type = '';
  if (block.content_type) {
    type = block.content_type.type_name;
  }

  if (type === 'text') {
    return <Text style={styles.text}>{block.body}</Text>;
  }

  if (type === 'photo') {
    return (
      <View>
        <Image source={{ uri: block.media_url }} style={styles.photo} />
        {block.body ? <Text style={styles.caption}>{block.body}</Text> : null}
      </View>
    );
  }

  if (type === 'song') {
    return (
      <Pressable style={styles.linkBox} onPress={() => Linking.openURL(block.media_url)}>
        <Text style={styles.linkTitle}>🎵 {block.body || 'Song'}</Text>
      </Pressable>
    );
  }

  if (type === 'link') {
    return (
      <Pressable style={styles.linkBox} onPress={() => Linking.openURL(block.media_url)}>
        <Text style={styles.linkTitle}>🔗 {block.body || block.media_url}</Text>
      </Pressable>
    );
  }

  if (type === 'rating') {
    return <Text style={styles.rating}>⭐ {block.body}</Text>;
  }

  return null;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 12,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#e5e5e5',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  username: { fontWeight: 'bold', fontSize: 16 },
  date: { color: '#888' },
  visibility: { color: '#888', fontSize: 12, marginBottom: 6 },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 6 },
  text: { fontSize: 15, marginVertical: 4 },
  photo: { width: '100%', height: 250, borderRadius: 8, marginVertical: 4 },
  caption: { color: '#555', fontSize: 14, marginBottom: 4 },
  linkBox: { backgroundColor: '#f3f3f3', borderRadius: 8, padding: 10, marginVertical: 4 },
  linkTitle: { fontSize: 15, fontWeight: '600' },
  rating: { fontSize: 15, marginVertical: 4 },
  smallButton: { marginTop: 8 },
  smallButtonText: { color: '#3b6ef5' },
});
