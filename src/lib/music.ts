import { AuthRequest, exchangeCodeAsync, refreshAsync, makeRedirectUri } from 'expo-auth-session';
import { randomUUID } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as Browser from 'expo-web-browser';
import { Platform } from 'react-native';

export type Song = { title: string; artist: string; url: string; artwork?: string };
export type Choice = Song & { playlist?: string };
export type Shelf = 'Recent' | 'Saved' | 'Playlists' | 'Search';
const discovery = { authorizationEndpoint: 'https://accounts.spotify.com/authorize', tokenEndpoint: 'https://accounts.spotify.com/api/token' };
const clientId = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID;
const callback = () => Platform.OS === 'web' ? location.origin + '/' : makeRedirectUri({ scheme: 'rnproject3', path: 'create' });

export function provider(url: string) {
  try {
    const host = new URL(url).hostname;
    if (host === 'open.spotify.com') return 'Spotify';
    if (host === 'music.apple.com' || host === 'embed.music.apple.com') return 'Apple Music';
  } catch {}
  return 'Music';
}

export function readSong(body: string | null, url: string): Song {
  if (body?.startsWith('tidbits-song:')) {
    try {
      const s = JSON.parse(body.slice('tidbits-song:'.length));
      if (typeof s.title === 'string' && typeof s.artist === 'string')
        return { title: s.title, artist: s.artist, url, artwork: typeof s.artwork === 'string' && s.artwork.startsWith('https://') ? s.artwork : undefined };
    } catch {}
  }
  const [title, ...artist] = (body || 'Song').split(' - ');
  return { title, artist: artist.join(' - '), url };
}

async function stored(owner: string, value?: string) {
  const key = 'tidbits.spotify.' + owner;
  if (Platform.OS === 'web') {
    if (value) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  }
  if (value) await SecureStore.setItemAsync(key, value);
  return SecureStore.getItemAsync(key);
}
export async function connectSpotify(owner: string) {
  if (!clientId) throw Error('Spotify setup is pending. You can still enter a song link.');
  const redirectUri = callback();
  const request = new AuthRequest({ clientId, redirectUri, usePKCE: true, scopes: ['user-library-read','user-read-recently-played','playlist-read-private','playlist-read-collaborative'] });
  const result = await request.promptAsync(discovery);
  if (result.type !== 'success') throw Error('Spotify connection canceled or declined.');
  const credentials = await exchangeCodeAsync({ clientId, redirectUri, code: result.params.code, extraParams: { code_verifier: request.codeVerifier! } }, discovery);
  await stored(owner, JSON.stringify(credentials.getRequestConfig()));
}

type SpotifyItem = { id: string; name: string; artists?: {name:string}[]; album?: {images:{url:string}[]}; external_urls?: {spotify:string} };
export async function browseSpotify(owner: string, shelf: Shelf, search: string, playlist?: string): Promise<Choice[]> {
  const raw = await stored(owner);
  if (!raw || !clientId) throw Error('Connect Spotify first.');
  let token = JSON.parse(raw);
  if (Date.now()/1000 >= token.issuedAt + token.expiresIn - 60) {
    const refreshed = await refreshAsync({clientId, refreshToken:token.refreshToken}, discovery);
    token = {...refreshed.getRequestConfig(), refreshToken:refreshed.refreshToken || token.refreshToken};
    await stored(owner, JSON.stringify(token));
  }
  const path = playlist ? 'playlists/'+encodeURIComponent(playlist)+'/items' :
    { Recent:'me/player/recently-played', Saved:'me/tracks', Playlists:'me/playlists', Search:'search?type=track&limit=10&q='+encodeURIComponent(search.trim()) }[shelf];
  const response = await fetch('https://api.spotify.com/v1/'+path, {headers:{Authorization:'Bearer '+token.accessToken}});
  if (!response.ok) throw Error('Spotify returned '+response.status+'. Reconnect or try another collection.');
  const json = await response.json();
  const items = json.tracks?.items ?? json.items ?? [];
  return items.flatMap((row: SpotifyItem & {track?:SpotifyItem;item?:SpotifyItem}) => {
    const item = row?.item ?? row?.track ?? row;
    if (!item?.id || !item.external_urls?.spotify) return [];
    return [{ title:item.name, artist:item.artists?.map(a=>a.name).join(', ') ?? '', artwork:item.album?.images[0]?.url, url:item.external_urls.spotify, playlist:shelf==='Playlists' && !playlist ? item.id : undefined }];
  });
}

export async function pickApple(): Promise<Song> {
  const host = process.env.EXPO_PUBLIC_APPLE_PICKER_URL;
  if (!host?.startsWith('https://')) throw Error('Apple Music setup is pending. You can still enter a song link.');
  const state = randomUUID();
  const redirect = callback();
  const page = new URL(host);
  page.searchParams.set('return',redirect);
  page.searchParams.set('state',state);
  const result = await Browser.openAuthSessionAsync(page.href,redirect);
  if (result.type !== 'success') throw Error('Apple Music selection canceled.');
  const params = new URL(result.url).searchParams;
  if (params.get('state') !== state) throw Error('Invalid music selection.');
  const song = JSON.parse(params.get('song') || '{}');
  if (typeof song.title !== 'string' || typeof song.artist !== 'string' || provider(song.url)!=='Apple Music') throw Error('Invalid Apple Music song.');
  return { title: song.title, artist: song.artist, url: song.url, artwork: typeof song.artwork === 'string' && song.artwork.startsWith('https://') ? song.artwork : undefined };
}

type CatalogTrack = {
  trackName?: string;
  artistName?: string;
  trackViewUrl?: string;
  artworkUrl100?: string;
};

export async function searchCatalog(term: string): Promise<Song[]> {
  const params = new URLSearchParams({ term: term.trim(), entity: 'song', limit: '20' });
  const response = await fetch('https://itunes.apple.com/search?' + params);
  if (!response.ok) throw Error('Song search is unavailable. Try again or paste a link.');
  const { results } = await response.json() as { results: CatalogTrack[] };
  return results.flatMap(track => {
    if (!track.trackName || !track.trackViewUrl || provider(track.trackViewUrl) !== 'Apple Music') return [];
    return [{ title: track.trackName, artist: track.artistName ?? '', url: track.trackViewUrl, artwork: track.artworkUrl100 }];
  });
}
