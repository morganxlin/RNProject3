//database functions for creating and reading tidbits.

// TODO(plug-in): point this at Morgan's Supabase client file if it isn't lib/supabase.js
import { supabase } from '@/lib/supabase';

// CREATING TIDBITS

// Upload one photo and return its public URL
async function uploadPhoto(userId, uri) {
  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();
  const path = `${userId}/${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from('tidbit-photos')
    .upload(path, arrayBuffer, { contentType: 'image/jpeg' });
  if (error) throw error;

  const { data } = supabase.storage.from('tidbit-photos').getPublicUrl(path);
  return data.publicUrl;
}

// blocks looks like: [{ type: 'text', text: 'hi' }, { type: 'photo', uri: '...' },
//                     { type: 'song', url: '...', title: '...', artist: '...' },
//                     { type: 'link', url: '...', title: '...' }]
export async function createTidbit(blocks, visibility) {
  const { data: { user } } = await supabase.auth.getUser();

  // 1. Make the tidbit row
  const { data: tidbit, error } = await supabase
    .from('tidbits')
    .insert({ user_id: user.id, visibility: visibility })
    .select()
    .single();
  if (error) throw error;

  // 2. Build the block rows (upload photos first)
  const rows = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    let url = b.url || null;
    if (b.type === 'photo') {
      url = await uploadPhoto(user.id, b.uri);
    }
    rows.push({
      tidbit_id: tidbit.id,
      position: i,
      block_type: b.type,
      text_body: b.text || null,
      url: url,
      title: b.title || null,
      artist: b.artist || null,
    });
  }

  // 3. Save the blocks; if that fails, remove the empty tidbit
  const { error: blockError } = await supabase.from('content_blocks').insert(rows);
  if (blockError) {
    await supabase.from('tidbits').delete().eq('id', tidbit.id);
    throw blockError;
  }
  return tidbit;
}

// Change a tidbit between 'private' and 'friends'
export async function setVisibility(tidbitId, visibility) {
  const { error } = await supabase.from('tidbits').update({ visibility }).eq('id', tidbitId);
  if (error) throw error;
}

// READING TIDBITS

// Home feed: your tidbits + friends' shared tidbits (the database rules do the filtering)
// TODO(plug-in): change "username, avatar_url" to the columns in Morgan's profiles table
export async function getHomeFeed() {
  const { data, error } = await supabase
    .from('tidbits')
    .select('id, user_id, visibility, created_at, profiles(username, avatar_url), content_blocks(*)')
    .order('created_at', { ascending: false })
    .order('position', { referencedTable: 'content_blocks', ascending: true })
    .limit(20);
  if (error) throw error;
  return data;
}

// "My journal": only your own tidbits, including private ones
export async function getMyTidbits(userId) {
  const { data, error } = await supabase
    .from('tidbits')
    .select('id, user_id, visibility, created_at, content_blocks(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .order('position', { referencedTable: 'content_blocks', ascending: true });
  if (error) throw error;
  return data;
}
