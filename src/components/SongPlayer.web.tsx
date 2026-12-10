import { useState } from 'react';

function embedUrl(link: string) {
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:') return null;
    if (url.hostname === 'open.spotify.com') {
      const match = /^\/(?:intl-[a-z-]+\/)?track\/([a-zA-Z0-9]+)\/?$/.exec(url.pathname);
      return match ? 'https://open.spotify.com/embed/track/' + match[1] : null;
    }
    if (['music.apple.com','embed.music.apple.com'].includes(url.hostname)) {
      return 'https://embed.music.apple.com' + url.pathname + url.search;
    }
  } catch {}
  return null;
}

export default function SongPlayer({url}: {url:string}) {
  const [playing,setPlaying] = useState(false);
  const src = embedUrl(url);
  if (!src) return null;
  return playing
    ? <iframe title="Music provider player" src={src} allow="encrypted-media; autoplay" style={{width:'100%',height:152,border:0}} />
    : <button type="button" onClick={()=>setPlaying(true)}>Open player</button>;
}
