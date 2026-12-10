# Tidbits

*Know who they are, not just what they post.*

Social media makes it easy to keep up with what someone does. Does it help us get to know who they are? Tidbits is a mobile journaling app built around the small things that answer that question: a song someone keeps replaying, a photo of their study spot, or a thought they want to remember. Each entry can stay private, reach followers, or appear in the public feed.

[Mobile repository](https://github.com/morganxlin/RNProject3) · [Tidbits web project](https://tidbitz.netlify.app/)

## Inside the app

| Tab | What you can do |
| --- | --- |
| **Home** | Browse public Tidbits in Everyone, catch up in Following, or use Find friends to discover people and follow or unfollow them. Open a profile from the feed, react to a post, leave a comment, or start an entry from Today’s Prompt. |
| **Create** | Combine text, captioned photos, songs, and links in one entry. Add a mood and choose who can see the post. You can publish multiple Tidbits on the same day. |
| **Profile** | Revisit your posts, recent moods, posting streak, and follow counts. Save a Weekly Favorite by category and open the favorites page to see the week alongside the selected post. |

Supported Spotify and Apple Music links have inline players. The provider determines whether a preview or full playback is available. You can paste a song link even if you have never connected a music account.

## Run the mobile app

You’ll need Node.js and npm, access to the team’s configured Supabase project, and Expo Go on your phone for the standard journaling flow.

1. Clone the mobile repository and install the dependencies.

   ~~~sh
   git clone https://github.com/morganxlin/RNProject3.git
   cd RNProject3
   npm install
   ~~~

2. Create a file named `.env` next to `package.json`. Ask a teammate for the project URL and **publishable** key, then replace these placeholders. Expo bundles these values into the client. Keep service-role keys and music-provider signing secrets on a trusted server.

   ~~~ini
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ~~~

3. Run `npx expo start`. Connect your phone and computer to the same Wi-Fi network and scan the terminal QR code with Expo Go. Press `w` in the terminal for the browser version. After changing environment variables, restart Expo. If two servers are running, use the QR code from the terminal for this checkout.

4. Open **Home → Everyone** to browse public posts. Sign in to publish a Tidbit or try the social features. Native music-account authorization needs a development build with the registered callback scheme. For Spotify PKCE, the hosted Apple MusicKit picker, and provider setup, see [MUSIC.md](./MUSIC.md).

## How the pieces fit together

The mobile client uses React Native, Expo Router, and TypeScript. The three main screens live in [src/app/(tabs)](./src/app/%28tabs%29). Shared components in [src/components](./src/components) render posts and interactions across screens. [src/lib/tidbits.ts](./src/lib/tidbits.ts) handles journal data access, and [src/lib/supabase.ts](./src/lib/supabase.ts) configures the backend client.

Supabase provides authentication, PostgreSQL, and private photo storage. Each Tidbit has its own ID and timestamp, so entries from the same day can be selected individually as favorites. Streaks count distinct posting days. Photo captions and image files are retrieved separately. Reading a post’s text alone does not establish that its viewer can retrieve the image.

The run instructions assume the shared backend is already configured. The [Supabase SQL directory](./supabase) contains targeted changes for review, including the [multiple-post migration](./supabase/multiple-tidbits.sql). The root file `platforms_db.sql` is an older Oracle coursework script with DROP statements. Keep it out of the Supabase setup workflow.

## Who did what

- **Morgan Lin** led the technical foundation, Supabase integration, and UI/UX design. She designed the PostgreSQL schema and its keys, relationships, and integrity constraints. She implemented authentication, personalized profiles, and persistent storage and retrieval for mixed-content Tidbits. She also resolved private-photo access issues and led final integration and debugging.
- **Jaden Courtemanche** built the initial feed and Create screen and developed the reusable Tidbit card. She implemented the display logic that keeps different content types in their original order and organized the flow of data from the composer to the feed.
- **Derry Thompson** developed the initial Home interface and contributed to navigation, comments, and reactions. He tested how different content types rendered within posts and refined the interface for consistency and usability.
- **Angel Hernandez** developed the original Explore screen and contributed user discovery and follow/unfollow functionality. He helped implement Weekly Favorites and Today’s Prompt. Discovery and prompt responses are now accessible from Home.

## Challenges and lessons learned

Our original one-entry-per-day rule lived in the database. Changing the Create screen alone would still leave users hitting a duplicate-key error. Allowing several entries taught us to distinguish three concepts throughout the app: the individual post, the day that counts toward a streak, and the specific post chosen as a weekly favorite.

Photo access gave us another concrete lesson. A public post could show its caption while the photo appeared unavailable because the post and its file followed different access paths. We learned to check permissions from a second viewer’s account and to verify that making a public photo visible still protected private entries. Coordinating dependencies, Supabase settings, and GitHub revisions also showed us why the team needed to test the same checkout and communicate backend changes.

## How we used AI

We used Codex to adapt Supabase queries, draft SQL migrations, and troubleshoot music embeds and photo permissions. We used Claude to help test and debug features, resolve integration issues, and explore styling techniques that were new to the team.

## Checking a change

Run `npx expo lint` and `npx tsc --noEmit` from the project root. For a quick end-to-end check, publish two Tidbits on the same day, add a captioned photo and song to one, then reopen the app. Use a second account to check the post’s visibility and Following feed. Finally, select one of the entries as a Weekly Favorite and confirm the favorites page opens the intended post.
