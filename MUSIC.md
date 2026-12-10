# Music and posting setup

Apply supabase/multiple-tidbits.sql in the shared database after review. The migration retains posts, identity IDs, timestamps, foreign keys, RPC grants and photo policies. The existing create_tidbit RPC inserts a new identity row on every call. Weekly favorites reference the post ID. Streaks count distinct local post dates.

## Spotify

Register the app in the Spotify Developer Dashboard and set EXPO_PUBLIC_SPOTIFY_CLIENT_ID to its public client ID. Use the authorization code flow with PKCE. Register rnproject3://create for native development builds and the exact HTTPS web origin with a trailing slash for web. For local web testing use a registered loopback IP such as http://127.0.0.1:8081/ and open the app at that same address. Add test accounts in the dashboard if using development mode. Account eligibility and access to playlist contents depend on Spotify's app mode. Native refresh credentials use SecureStore. Browser credentials use local storage, scoped to the current Tidbits user. Reconnect to switch Spotify accounts.

## Apple Music

Host music-host/apple-picker.html on an HTTPS origin you control. Register a MusicKit identifier and Media Services private key with Apple. On a trusted server sign an ES256 Apple Music developer JWT with the key ID, team ID, issue time, expiry and the picker origin restriction. Keep the signing key on the server. Serve the following JSON at apple-config.json alongside the picker, refreshing the browser-facing developer token before expiry:

    {"developerToken":"<origin-restricted signed developer token>","allowedReturns":["rnproject3://create","https://YOUR-APP/"]}

Set EXPO_PUBLIC_APPLE_PICKER_URL to the HTTPS picker URL. Add the exact web development callback to allowedReturns when needed. MusicKit JS manages Apple authorization in the system browser. Only selected track metadata returns to Tidbits. Disconnect in the picker when switching Apple accounts on a shared device. Library and recent-history access require an eligible Apple Music account. Library-only tracks without a shareable catalog link are skipped.

Use a development build for native music authorization with the registered app scheme. Manual song links and the other Expo Go features remain available without provider configuration. Native playback opens the provider link. On web, Open player loads the official provider embed on demand. The provider controls playback availability.

Provider references: https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow and https://developer.apple.com/musickit/
