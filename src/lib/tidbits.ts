// lib/tidbits.ts — every database call the app makes, in one place.
// Each function maps to a query from the class SQL script (Q1-Q10).
// Security is enforced by the database (RLS), so these are just plain reads/writes.
import { supabase } from './supabase';

// ---------- types ----------
export type Visibility = 'public' | 'followers' | 'private';
export type BlockType = 'text' | 'photo' | 'song' | 'link' | 'rating';

export type ContentBlock = {
  position: number;
  body: string | null;
  media_url: string | null;
  content_type: { type_name: BlockType } | null;
};

export type Tidbit = {
  tidbit_id: number;
  user_id: number;
  tidbit_date: string; // 'YYYY-MM-DD'
  title: string;
  visibility: Visibility;
  mood: string | null;
  author: { user_id: number; username: string; display_name: string; avatar_url: string | null } | null;
  category: { category_name: string } | null;
  prompt: { prompt_text: string } | null;
  content: ContentBlock[];
};

// Columns to fetch for a tidbit, including its author, category, prompt and
// content blocks (the weak entity) in a single request.
const TIDBIT_SELECT = `
  tidbit_id, user_id, tidbit_date, title, visibility, mood,
  author:users!fk_tidbit_user ( user_id, username, display_name, avatar_url ),
  category ( category_name ),
  prompt ( prompt_text ),
  content ( position, body, media_url, content_type ( type_name ) )
`;

// Today's date on the PHONE (not the server, which runs on UTC).
export function localDate(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function check<T>(data: T, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  return data;
}

// ---------- auth ----------
export async function signUp(email: string, password: string, username?: string, displayName?: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // read by the handle_new_user trigger to fill in the users row
    options: { data: { username, display_name: displayName } },
  });
  return check(data, error);
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return check(data, error);
}

export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  check(null, error);
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Please try again.';
}

// The users row of whoever is signed in (null if signed out)
export async function getMyProfile() {
  const { data: me, error } = await supabase.rpc('app_user_id');
  check(me, error);
  if (me == null) return null;
  const res = await supabase
    .from('users')
    .select('user_id, username, display_name, bio, avatar_url')
    .eq('user_id', me)
    .single();
  return check(res.data, res.error);
}

// ---------- reads ----------

// Q1. Today's prompt (null if there isn't one)
export async function getTodaysPrompt() {
  const { data, error } = await supabase
    .from('prompt')
    .select('prompt_id, prompt_text, prompt_date')
    .eq('prompt_date', localDate())
    .maybeSingle();
  return check(data, error);
}

// Q9. RLS controls which rows each account can read.
export async function getFeed(signedIn: boolean, signal: AbortSignal, followingOf?: number): Promise<Tidbit[]> {
  const query = supabase.from('tidbit').select(TIDBIT_SELECT);
  if (followingOf !== undefined) {
    const follows = await supabase.from('follow').select('followee_id').eq('follower_id', followingOf).abortSignal(signal);
    query.in('user_id', [followingOf, ...(check(follows.data, follows.error) ?? []).map(row => row.followee_id)]);
  }
  if (!signedIn) query.eq('visibility', 'public');
  const { data, error } = await query
    .order('tidbit_date', { ascending: false })
    .order('created_at', { ascending: false })
    .order('tidbit_id', { ascending: false })
    .order('position', { referencedTable: 'content', ascending: true })
    .limit(50)
    .abortSignal(signal);
  return resolveTidbitPhotos(check(data, error) as unknown as Tidbit[]);
}

// Q2. Public tidbits in one category
export async function getTidbitsInCategory(categoryName: string): Promise<Tidbit[]> {
  const { data, error } = await supabase
    .from('tidbit')
    .select(`${TIDBIT_SELECT}, cat:category!inner ( category_name )`)
    .eq('cat.category_name', categoryName)
    .eq('visibility', 'public')
    .order('tidbit_date')
    .order('created_at')
    .order('tidbit_id')
    .order('position', { referencedTable: 'content', ascending: true });
  return resolveTidbitPhotos(check(data, error) as unknown as Tidbit[]);
}

// Q8. One tidbit with its content blocks in order
export async function getTidbit(tidbitId: number): Promise<Tidbit | null> {
  const { data, error } = await supabase
    .from('tidbit')
    .select(TIDBIT_SELECT)
    .eq('tidbit_id', tidbitId)
    .order('position', { referencedTable: 'content', ascending: true })
    .maybeSingle();
  const tidbit = check(data, error) as unknown as Tidbit | null;
  if (!tidbit) return null;
  const [resolved] = await resolveTidbitPhotos([tidbit]);
  return resolved;
}

export async function getComments(tidbitId: number) {
  const { data, error } = await supabase
    .from('comments')
    .select('comment_id, body, created_at, author:users!fk_comments_user ( username, display_name )')
    .eq('tidbit_id', tidbitId)
    .order('created_at');
  return check(data, error);
}

// Q3. Weekly favorites for a user, with the featured tidbit
export type WeeklyFavorite = {
  favorite_id: number;
  week_start_date: string;
  note: string | null;
  category: { category_name: string } | null;
  tidbit: Tidbit | null;
};

export async function getWeeklyFavorites(userId: number, week?: string): Promise<WeeklyFavorite[]> {
  const query = supabase.from('weekly_favorite')
    .select(`favorite_id, week_start_date, note, category(category_name), tidbit(${TIDBIT_SELECT})`)
    .eq('user_id', userId);
  if (week) query.eq('week_start_date', week);
  const { data, error } = await query.order('week_start_date', {ascending: false})
    .order('favorite_id').order('position', {referencedTable: 'tidbit.content'});
  const picks = check(data, error) as unknown as WeeklyFavorite[];
  await resolveTidbitPhotos(picks.flatMap(pick => pick.tidbit ? [pick.tidbit] : []));
  return picks;
}

// Q4. Tidbits per category
export async function getCategoryCounts() {
  const { data, error } = await supabase
    .from('category_counts')
    .select('*')
    .order('tidbit_count', { ascending: false })
    .order('category_name');
  return check(data, error);
}

// Q5. Streaks (pass a date like '2026-12-02' to reproduce the class output)
export async function getStreaks(asOf: string = localDate()) {
  const { data, error } = await supabase.rpc('get_streaks', { p_as_of: asOf });
  return check(data, error) as {
    user_id: number; username: string; longest_streak: number; current_streak: number;
  }[];
}

// Q6. Most-commented tidbits
export async function getMostCommented() {
  const { data, error } = await supabase.from('most_commented').select('*');
  return check(data, error);
}

// Q7. Reaction/comment counts per tidbit, follower counts per user
export async function getTidbitStats(tidbitIds: number[]) {
  const { data, error } = await supabase.from('tidbit_stats').select('*').in('tidbit_id', tidbitIds);
  return check(data, error);
}

export async function getUserStats(userId: number) {
  const { data, error } = await supabase.from('user_stats').select('*').eq('user_id', userId).single();
  return check(data, error);
}

export async function getCategories() {
  const { data, error } = await supabase.from('category').select('category_id, category_name').order('category_name');
  return check(data, error);
}

// ---------- writes (must be signed in) ----------

export type NewBlock = { type: BlockType; body?: string; media_url?: string };

// Creates the tidbit and all of its blocks in one all-or-nothing call.
export async function createTidbit(input: {
  title: string;
  visibility?: Visibility;
  mood?: string;
  categoryId?: number;
  promptId?: number;
  blocks: NewBlock[];
  date?: string;
}): Promise<number> {
  const { data, error } = await supabase.rpc('create_tidbit', {
    p_title: input.title,
    p_tidbit_date: input.date ?? localDate(),
    p_visibility: input.visibility ?? 'public',
    p_mood: input.mood ?? null,
    p_category_id: input.categoryId ?? null,
    p_prompt_id: input.promptId ?? null,
    p_blocks: input.blocks,
  });
  return check(data, error) as number;
}

export async function setVisibility(tidbitId: number, userId: number, visibility: Visibility) {
  const { error } = await supabase
    .from('tidbit')
    .update({ visibility })
    .eq('tidbit_id', tidbitId)
    .eq('user_id', userId)
    .select('tidbit_id')
    .single();
  check(null, error);
}

const photoBucket = 'tidbit-photos';
const photoPrefix = `storage://${photoBucket}/`;

export async function uploadTidbitPhoto(authId: string, uri: string, mimeType?: string | null) {
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Could not read the selected photo.');
  const contentType = mimeType || response.headers.get('Content-Type');
  if (!contentType?.startsWith('image/')) throw new Error('Choose a supported image.');
  const { data, error } = await supabase.storage.from(photoBucket).upload(
    `${authId}/${Date.now()}-${Math.random().toString(36).slice(2)}`,
    await response.arrayBuffer(),
    { contentType },
  );
  if (error && /bucket not found/i.test(error.message)) {
    throw new Error('Photo uploads need the tidbit-photos bucket to be set up in Supabase.');
  }
  return photoPrefix + check(data, error)!.path;
}

export async function removeUploadedPhotos(mediaUrls: string[]) {
  if (mediaUrls.length) {
    const { error } = await supabase.storage.from(photoBucket).remove(
      mediaUrls.map((url) => url.slice(photoPrefix.length)),
    );
    check(null, error);
  }
}

async function resolveTidbitPhotos(tidbits: Tidbit[]) {
  const photos = tidbits.flatMap(({ content }) => content).filter(
    (block) => block.content_type?.type_name === 'photo' && block.media_url?.startsWith(photoPrefix),
  );
  if (!photos.length) return tidbits;

  const paths = [...new Set(photos.map((photo) => photo.media_url!.slice(photoPrefix.length)))];
  const { data } = await supabase.storage.from(photoBucket).createSignedUrls(paths, 600);
  const urls = new Map(data?.map(({ path, signedUrl }) => [path, signedUrl]));
  for (const photo of photos) {
    photo.media_url = urls.get(photo.media_url!.slice(photoPrefix.length)) ?? null;
  }
  return tidbits;
}

export async function deleteTidbit(tidbitId: number) {
  const { error } = await supabase.from('tidbit').delete().eq('tidbit_id', tidbitId).select('tidbit_id').single();
  check(null, error);
}

// user_id is filled in by the database from the login, so we never send it
export async function addComment(tidbitId: number, body: string) {
  const { data, error } = await supabase.from('comments').insert({ tidbit_id: tidbitId, body }).select().single();
  return check(data, error);
}

export async function react(tidbitId: number) {
  const { error } = await supabase.from('reaction').insert({ tidbit_id: tidbitId });
  if (error && error.code !== '23505') throw new Error(error.message); // 23505 = already reacted
}

export async function unreact(tidbitId: number, myUserId: number) {
  const { error } = await supabase.from('reaction').delete().eq('tidbit_id', tidbitId).eq('user_id', myUserId);
  check(null, error);
}

export async function follow(userId: number) {
  const { error } = await supabase.from('follow').insert({ followee_id: userId });
  if (error && error.code !== '23505') throw new Error(error.message);
}

export async function unfollow(userId: number, myUserId: number) {
  const { error } = await supabase.from('follow').delete().eq('follower_id', myUserId).eq('followee_id', userId);
  check(null, error);
}

export async function updateMyProfile(myUserId: number, changes: { display_name?: string; bio?: string; avatar_url?: string }) {
  const { error } = await supabase.from('users').update(changes).eq('user_id', myUserId);
  check(null, error);
}

export async function getProfilePage(userId: number, viewer?: number) {
  const [user, stats, posts, following] = await Promise.all([
    supabase.from('users').select('user_id,username,display_name,bio,avatar_url').eq('user_id',userId).single(),
    getUserStats(userId),
    supabase.from('tidbit').select(TIDBIT_SELECT).eq('user_id',userId)
      .order('tidbit_date',{ascending:false}).order('created_at',{ascending:false}).order('tidbit_id',{ascending:false})
      .order('position',{referencedTable:'content'}).limit(50),
    viewer && viewer !== userId ? supabase.from('follow').select('followee_id').eq('follower_id',viewer).eq('followee_id',userId).maybeSingle() : null,
  ]);
  if (following?.error) throw new Error(following.error.message);
  return {user:check(user.data,user.error)!,stats,following:!!following?.data,
    posts:await resolveTidbitPhotos(check(posts.data,posts.error) as unknown as Tidbit[])};
}

export async function getDiscussion(id: number, viewer?:number) {
  const [comments, count, mine] = await Promise.all([
    supabase.from('comments').select('comment_id,user_id,body,author:users!fk_comments_user(display_name,username)').eq('tidbit_id',id).order('created_at'),
    supabase.from('reaction').select('tidbit_id',{head:true,count:'exact'}).eq('tidbit_id',id),
    viewer ? supabase.from('reaction').select('user_id').eq('tidbit_id',id).eq('user_id',viewer).maybeSingle() : null,
  ]);
  for (const result of [comments,count,mine]) if(result?.error) throw new Error(result.error.message);
  return {comments:(comments.data ?? []) as unknown as {comment_id:number;user_id:number;body:string;author:{display_name:string;username:string}|null}[], count:count.count ?? 0, reacted:!!mine?.data};
}

export async function removeComment(id:number, viewer:number) {
  const {error}=await supabase.from('comments').delete().eq('comment_id',id).eq('user_id',viewer).select('comment_id').single();
  check(null,error);
}

export async function findPeople(term: string, viewer?: number) {
  const fields = 'user_id,username,display_name';
  const pattern = '%' + term.trim().replace(/[\\%_]/g, '\\$&') + '%';
  const by = async (column: 'username'|'display_name') => {
    const query = supabase.from('users').select(fields).ilike(column, pattern).order('username').limit(12);
    if (viewer) query.neq('user_id',viewer);
    const {data,error} = await query;
    return check(data,error) ?? [];
  };
  const users = [...new Map((await Promise.all([by('username'),by('display_name')])).flat().map(u=>[u.user_id,u])).values()];
  const follows = viewer && users.length ? await supabase.from('follow').select('followee_id').eq('follower_id',viewer).in('followee_id',users.map(u=>u.user_id)) : null;
  const ids = new Set((check(follows?.data,follows?.error ?? null) ?? []).map(row=>row.followee_id));
  return users.map(u=>({...u,following:ids.has(u.user_id)}));
}

export function weekOf(day:string) {
  const date=new Date(day+'T12:00:00');
  date.setDate(date.getDate()-(date.getDay()+6)%7);
  return localDate(date);
}

export async function savePick(viewer:number,post:Tidbit,category:number,note:string) {
  const {error}=await supabase.from('weekly_favorite').upsert({user_id:viewer,tidbit_id:post.tidbit_id,
    category_id:category,week_start_date:weekOf(post.tidbit_date),note:note.trim()||null},
    {onConflict:'user_id,category_id,week_start_date'});
  check(null,error);
}

export async function forgetPick(viewer:number,id:number) {
  const {error}=await supabase.from('weekly_favorite').delete().eq('user_id',viewer).eq('favorite_id',id).select('favorite_id').single();
  check(null,error);
}
