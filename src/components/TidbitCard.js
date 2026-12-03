// components/TidbitCard.js
// Shows ONE tidbit: who posted it, when, and all of its blocks in order.
// Derry can restyle everything in the "styles" section at the bottom.

import { View, Text, Image, Pressable, Linking, StyleSheet } from 'react-native';

export default function TidbitCard(props) {
  const tidbit = props.tidbit;

  // TODO(plug-in): change "username" if Morgan's profiles table uses a different column name
  let username = 'Me';
  if (tidbit.profiles) {
    username = tidbit.profiles.username;
  }

  const date = new Date(tidbit.created_at).toLocaleDateString();

  let blocks = tidbit.content_blocks;
  if (!blocks) {
    blocks = [];
  }

  return (
    <View style={styles.card}>
      {/* Top row: username, date, and private/friends label */}
      <View style={styles.header}>
        <Text style={styles.username}>{username}</Text>
        <Text style={styles.date}>{date}</Text>
      </View>
      <Text style={styles.visibility}>
        {tidbit.visibility === 'private' ? '🔒 Private' : '👥 Friends'}
      </Text>

      {/* The blocks */}
      {blocks.map(function (block) {
        return <Block key={block.id} block={block} />;
      })}

      {/* Optional button to switch private/friends (only shown if the screen passes onToggleVisibility) */}
      {props.onToggleVisibility ? (
        <Pressable style={styles.smallButton} onPress={props.onToggleVisibility}>
          <Text style={styles.smallButtonText}>
            Make {tidbit.visibility === 'private' ? 'visible to friends' : 'private'}
          </Text>
        </Pressable>
      ) : null}

      {/* TODO(plug-in): Angel's comments + reactions go here.
          The feed screen can pass them in as props.footer */}
      {props.footer}
    </View>
  );
}

// Draws one block depending on its type
function Block(props) {
  const block = props.block;

  if (block.block_type === 'text') {
    return <Text style={styles.text}>{block.text_body}</Text>;
  }

  if (block.block_type === 'photo') {
    return <Image source={{ uri: block.url }} style={styles.photo} />;
  }

  if (block.block_type === 'song') {
    return (
      <Pressable style={styles.linkBox} onPress={() => Linking.openURL(block.url)}>
        <Text style={styles.linkTitle}>🎵 {block.title || 'Song'}</Text>
        {block.artist ? <Text style={styles.linkSub}>{block.artist}</Text> : null}
      </Pressable>
    );
  }

  if (block.block_type === 'link') {
    return (
      <Pressable style={styles.linkBox} onPress={() => Linking.openURL(block.url)}>
        <Text style={styles.linkTitle}>🔗 {block.title || block.url}</Text>
      </Pressable>
    );
  }

  return null;
}


// bare minimum so the card works. Derry style however 
const styles = StyleSheet.create({
  card: { padding: 12, borderBottomWidth: 1, borderColor: '#ddd' },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  username: { fontWeight: 'bold' },
  date: {},
  visibility: {},
  text: {},
  photo: { width: '100%', height: 250 }, // keep a width + height or photos won't show
  linkBox: { paddingVertical: 6 },
  linkTitle: {},
  linkSub: {},
  smallButton: {},
  smallButtonText: {},
});
