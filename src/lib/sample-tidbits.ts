// Sample tidbits the team posts by hand (ported from the old src/app/index.js).
// The feed shows the public ones next to the real Supabase tidbits.
// Ids are negative so they can never collide with, or be mistaken for, database rows.
import type { Tidbit } from './tidbits';

export const SAMPLE_TIDBITS: Tidbit[] = [
  {
    tidbit_id: -5, user_id: -1, title: 'Rainy afternoon in', tidbit_date: '2026-12-02',
    visibility: 'followers', mood: 'cozy',
    author: { user_id: -1, username: 'morgan', display_name: 'Morgan Lin', avatar_url: null },
    category: null, prompt: null,
    content: [
      { position: 1, content_type: { type_name: 'photo' }, body: 'Rain on the window, blanket on the couch.',
        media_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Raindrops_on_car_window_in_evening_sun.jpg/960px-Raindrops_on_car_window_in_evening_sun.jpg' },
    ],
  },
  {
    tidbit_id: -4, user_id: -1, title: "Grandma's dumplings", tidbit_date: '2026-12-01',
    visibility: 'public', mood: 'nostalgic',
    author: { user_id: -1, username: 'morgan', display_name: 'Morgan Lin', avatar_url: null },
    category: null, prompt: null,
    content: [
      { position: 1, content_type: { type_name: 'photo' }, body: null,
        media_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Chinese_dumplings_%28Jiaozi%29_%282196005904%29.jpg/960px-Chinese_dumplings_%28Jiaozi%29_%282196005904%29.jpg' },
      { position: 2, content_type: { type_name: 'text' }, body: 'Pork and chive, folded the way she taught me.', media_url: null },
      { position: 3, content_type: { type_name: 'rating' }, body: '10/10', media_url: null },
    ],
  },
  {
    tidbit_id: -9, user_id: -3, title: '', tidbit_date: '2026-11-29',
    visibility: 'public', mood: 'Tired',
    author: { user_id: -3, username: 'Angel', display_name: 'Angel Hernandez', avatar_url: null },
    category: null, prompt: null,
    content: [
      { position: 1, content_type: { type_name: 'photo' }, body: 'It is gonna be fun having to relearn all of this',
        media_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/NYC_subway-4D.svg/960px-NYC_subway-4D.svg.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail' },
    ],
  },
  {
    tidbit_id: -6, user_id: -2, title: 'Found this at a record store', tidbit_date: '2026-11-26',
    visibility: 'public', mood: 'excited',
    author: { user_id: -2, username: 'DT', display_name: 'Derry Thompson', avatar_url: null },
    category: null, prompt: null,
    content: [
      { position: 1, content_type: { type_name: 'song' }, body: 'Here Comes the Sun - The Beatles',
        media_url: 'https://embed.music.apple.com/us/album/here-comes-the-sun/1441164426?i=1441164589' },
      { position: 2, content_type: { type_name: 'text' }, body: 'Vinyl find of the year.', media_url: null },
    ],
  },
  {
    tidbit_id: -3, user_id: -2, title: 'Return Of A Star', tidbit_date: '2026-12-08',
    visibility: 'public', mood: 'Excited',
    author: { user_id: -2, username: 'DT', display_name: 'Derry Thompson', avatar_url: null },
    category: null, prompt: null,
    content: [
      { position: 1, content_type: { type_name: 'photo' }, body: null,
        media_url: 'https://static01.nyt.com/athletic/uploads/wp/2026/12/08092813/GettyImages-2308767203-1024x683.jpg?width=1000&quality=70&auto=webp' },
      { position: 2, content_type: { type_name: 'text' }, body: 'Curry greatest PG of all time.', media_url: null },
    ],
  },
];

// Adds the public sample tidbits to a feed, newest first, skipping any that the
// database already returned (same title and date).
export function withSampleTidbits(feed: Tidbit[]): Tidbit[] {
  const key = (t: Tidbit) => `${t.tidbit_date}|${t.title}`;
  const inFeed = new Set(feed.map(key));
  const samples = SAMPLE_TIDBITS.filter((t) => t.visibility === 'public' && !inFeed.has(key(t)));
  return [...feed, ...samples].sort((a, b) => b.tidbit_date.localeCompare(a.tidbit_date));
}
