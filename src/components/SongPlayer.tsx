import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function SongPlayer({src}: {src: string}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <Pressable accessibilityRole="button" onPress={() => setFailed(false)}>
      <Text>Player couldn’t load. Tap to retry.</Text>
    </Pressable>;
  }
  return (
    <View style={{height: 175}}>
      <WebView
        source={{uri: src}}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction
        scrollEnabled={false}
        setSupportMultipleWindows={false}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={request =>
          request.isTopFrame === false || request.url === src || request.url === 'about:blank'
        }
        onError={() => setFailed(true)}
      />
    </View>
  );
}
