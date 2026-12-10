export default function SongPlayer({src}: {src: string}) {
  return <iframe title="Song player" src={src} loading="lazy" allow="encrypted-media; autoplay"
    style={{width: '100%', height: 175, border: 0}} />;
}
