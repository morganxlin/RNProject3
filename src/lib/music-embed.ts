export function embedUrl(link: string) {
  try {
    const url = new URL(link);
    if (url.username || url.password || url.port || url.protocol !== 'https:') return null;
    if (url.hostname === 'open.spotify.com') {
      const match = /^\/(?:intl-[a-z-]+\/)?track\/([a-zA-Z0-9]+)\/?$/.exec(url.pathname);
      return match ? 'https://open.spotify.com/embed/track/' + match[1] : null;
    }
    if (['music.apple.com','embed.music.apple.com'].includes(url.hostname) && /^\/[a-z]{2}\/(album|song|playlist)\//i.test(url.pathname)) {
      return 'https://embed.music.apple.com' + url.pathname + url.search;
    }
  } catch {}
  return null;
}

