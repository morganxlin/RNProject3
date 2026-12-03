// src/lib/tidbits.js
// All of Jaden's database functions for creating and reading tidbits.
// Matches Morgan's schema in platforms_db.sql:
//   users, tidbit, content, content_type, follow

import { supabase } from '@/lib/supabase';

// The ids in Morgan's content_type table (from the order she inserts them)
const CONTENT_TYPE_IDS = { text: 1, photo: 2, song: 3, link: 4, rating: 5 };

// ---------- WHO IS LOGGED IN ----------

// Morgan's users table uses a number for user_id, but Supabase login gives a text id.
// TODO(plug-in): ask Morgan which column in users holds the Supabase login id.
// This assumes it is called "auth_id". Change it here if hers is different.
export async function getMyUserId() {
  // While src/lib/supabase.js is still the placeholder, give a clear message instead of a crash
  if (!supabase) {
    throw new Error('The app is not connected to the database yet.');
  }
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('users')
    .select('user_id')
    .eq('auth_id', user.id)
    .single();
  if (error) throw error;
  return data.user_id;
}

// Today's date as 'YYYY-MM-DD' (for tidbit_date)
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// ---------- CREATING TIDBITS ----------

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

// Turns one block from the Create screen into a row for the content table
// (Morgan's content table only has "body" and "media_url")
function blockToRow(block, tidbitId, position, mediaUrl) {
  let body = null;
  let url = null;

  if (block.type === 'text') {
    body = block.text;
  } else if (block.type === 'photo') {
    body = block.caption || null; // optional caption
    url = mediaUrl;
  } else if (block.type === 'song') {
    // stored like Morgan's sample data: "Song Title - Artist"
    body = block.title;
    if (block.artist) {
      body = body + ' - ' + block.artist;
    }
    url = block.url;
  } else if (block.type === 'link') {
    body = block.title || null;
    url = block.url;
  }

  return {
    tidbit_id: tidbitId,
    position: position,
    content_type_id: CONTENT_TYPE_IDS[block.type],
    body: body,
    media_url: url,
  };
}

// blocks looks like: [{ type: 'text', text: 'hi' }, { type: 'photo', uri: '...', caption: '...' },
//                     { type: 'song', url: '...', title: '...', artist: '...' },
//                     { type: 'link', url: '...', title: '...' }]
// visibility is 'public', 'followers', or 'private'
export async function createTidbit(title, blocks, visibility) {
  const userId = await getMyUserId();

  // 1. Make the tidbit row
  const { data: tidbit, error } = await supabase
    .from('tidbit')
    .insert({
      user_id: userId,
      title: title,
      tidbit_date: todayString(),
      visibility: visibility,
    })
    .select()
    .single();

  if (error) {
    // 23505 = breaks a UNIQUE rule; Morgan's schema allows one tidbit per user per day
    if (error.code === '23505') {
      throw new Error("You already posted a tidbit today. Come back tomorrow!");
    }
    throw error;
  }

  // 2. Build the content rows (upload photos first). Positions start at 1 like Morgan's data.
  const rows = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    let mediaUrl = null;
    if (block.type === 'photo') {
      mediaUrl = await uploadPhoto(userId, block.uri);
    }
    rows.push(blockToRow(block, tidbit.tidbit_id, i + 1, mediaUrl));
  }

  // 3. Save the content; if that fails, remove the empty tidbit
  const { error: contentError } = await supabase.from('content').insert(rows);
  if (contentError) {
    await supabase.from('tidbit').delete().eq('tidbit_id', tidbit.tidbit_id);
    throw contentError;
  }
  return tidbit;
}

// Change a tidbit's visibility ('public', 'followers', or 'private')
export async function setVisibility(tidbitId, visibility) {
  const { error } = await supabase
    .from('tidbit')
    .update({ visibility: visibility, updated_at: new Date().toISOString() })
    .eq('tidbit_id', tidbitId);
  if (error) throw error;
}

// ---------- READING TIDBITS ----------

// What we ask for each tidbit: the tidbit, who wrote it, and its content blocks in order
const TIDBIT_FIELDS =
  'tidbit_id, user_id, title, tidbit_date, visibility, mood, created_at, ' +
  'users(username, display_name, avatar_url), ' +
  'content(position, body, media_url, content_type(type_name))';

// Home feed (same rules as Morgan's Q9):
//   my own tidbits + anyone's public tidbits + 'followers' tidbits from people I follow
export async function getHomeFeed() {
  const myId = await getMyUserId();

  // Who do I follow?
  const { data: follows, error: followError } = await supabase
    .from('follow')
    .select('followee_id')
    .eq('follower_id', myId);
  if (followError) throw followError;

  const followingIds = follows.map((row) => row.followee_id);

  // Build the "OR" filter
  let filter = `user_id.eq.${myId},visibility.eq.public`;
  if (followingIds.length > 0) {
    filter = filter + `,and(visibility.eq.followers,user_id.in.(${followingIds.join(',')}))`;
  }

  const { data, error } = await supabase
    .from('tidbit')
    .select(TIDBIT_FIELDS)
    .or(filter)
    .order('tidbit_date', { ascending: false })
    .order('created_at', { ascending: false })
    .order('position', { referencedTable: 'content', ascending: true })
    .limit(30);
  if (error) throw error;
  return data;
}

// "My journal": only my own tidbits, including private ones
export async function getMyTidbits() {
  const myId = await getMyUserId();
  const { data, error } = await supabase
    .from('tidbit')
    .select(TIDBIT_FIELDS)
    .eq('user_id', myId)
    .order('tidbit_date', { ascending: false })
    .order('position', { referencedTable: 'content', ascending: true });
  if (error) throw error;
  return data;
}
