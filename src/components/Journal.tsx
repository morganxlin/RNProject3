// The scrapbook kit: palette, type, and the small paper pieces every screen reuses.
import { useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo, Animated, Image, Platform, Pressable, StyleSheet, Text, View,
  type StyleProp, type ViewStyle,
} from 'react-native';

export const colors = {
  background: '#f6eedd', paper: '#fffaf0', ink: '#4a3428', soft: '#7a6255', accent: '#9a4f58',
  rose: '#dba9a5', lavender: '#cfc4e4', sage: '#b3c0a1', butter: '#f4df9a', line: '#e0d2ba',
};
export const tints = [colors.rose, colors.lavender, colors.sage, colors.butter];

export const serif = Platform.select({ ios: 'Bodoni 72', android: 'serif', default: 'Fraunces, Georgia, serif' });
export const hand = Platform.select({ ios: 'Bradley Hand', android: 'cursive', default: 'Caveat, "Bradley Hand", cursive' });
export const body = Platform.select({ web: 'Karla, system-ui, sans-serif' });

const web = Platform.OS === 'web';
export const native = !web; // Animated's native driver is not available on web

if (web && typeof document !== 'undefined' && !document.getElementById('tidbits-fonts')) {
  const link = document.createElement('link');
  link.id = 'tidbits-fonts';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=Karla:wght@400;600&display=swap';
  document.head.appendChild(link);
}

// People who ask their device for less motion get none of the wiggles.
let calm = false;
if (!web || typeof window !== 'undefined') {
  AccessibilityInfo.isReduceMotionEnabled().then((value) => { calm = value; }).catch(() => {});
}
export const stillness = () => calm;

// An animated value that lives as long as the component (react-native-web has no useAnimatedValue).
export function useValue(start: number) {
  return useState(() => new Animated.Value(start))[0];
}

export const journal = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  heading: { fontFamily: serif, fontSize: 24, fontWeight: '600', color: colors.ink },
  panel: {
    backgroundColor: colors.paper, padding: 18, gap: 10, margin: 14,
    borderTopLeftRadius: 4, borderTopRightRadius: 18, borderBottomRightRadius: 5, borderBottomLeftRadius: 14,
    boxShadow: '3px 4px 0 rgba(74,52,40,0.08)',
  },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 14 },
  input: {
    borderBottomWidth: 1.5, borderColor: colors.line, paddingVertical: 8, paddingHorizontal: 2,
    color: colors.ink, fontFamily: body, fontSize: 16,
  },
  chip: { minHeight: 40, justifyContent: 'center' },
  link: {
    fontFamily: hand, fontSize: 20, color: colors.ink,
    textDecorationLine: 'underline', textDecorationStyle: 'dotted', textDecorationColor: colors.accent,
  },
  quiet: { fontFamily: hand, fontSize: 20, color: colors.soft },
  text: { fontFamily: body, fontSize: 16, lineHeight: 24, color: colors.ink },
  note: { fontFamily: hand, fontSize: 18, color: colors.soft },
  error: { color: '#9a3041', fontFamily: body },
});

// A handwritten link. `quiet` drops the underline, for the unselected choice in a set.
export function Action({ label, onPress, disabled = false, quiet }: {
  label: string; onPress: () => void; disabled?: boolean; quiet?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={quiet === false ? { selected: true } : undefined}
      disabled={disabled} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [journal.chip, { opacity: disabled ? 0.5 : pressed ? 0.6 : 1 }]}>
      <Text style={quiet ? journal.quiet : journal.link}>{label}</Text>
    </Pressable>
  );
}

// A strip of washi tape. Give it a position to stick it over the edge of something.
export function Tape({ color = colors.butter, tilt = -3, style }: { color?: string; tilt?: number; style?: StyleProp<ViewStyle> }) {
  return <View aria-hidden pointerEvents="none" style={[{
    position: 'absolute', top: -10, alignSelf: 'center', width: 76, height: 22, backgroundColor: color, opacity: 0.85,
    borderLeftWidth: 3, borderRightWidth: 3, borderColor: 'rgba(255,250,240,0.55)', transform: [{ rotate: tilt + 'deg' }],
  }, style]} />;
}

// A label cut from tape that you can press: the one loud action on a screen.
export function Sticker({ label, onPress, color = colors.butter, tilt = -2, disabled = false, dark, children }: {
  label: string; onPress: () => void; color?: string; tilt?: number; disabled?: boolean; dark?: boolean; children?: ReactNode;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: dark ? colors.ink : color, paddingVertical: 8, paddingHorizontal: 16, minHeight: 40, justifyContent: 'center',
        borderTopLeftRadius: 2, borderTopRightRadius: 6, borderBottomRightRadius: 2, borderBottomLeftRadius: 7,
        opacity: disabled ? 0.5 : 1, transform: [{ rotate: tilt + 'deg' }, { scale: pressed ? 0.95 : 1 }],
      })}>
      {children ?? <Text style={{ fontFamily: hand, fontSize: 20, color: dark ? colors.paper : colors.ink }}>{label}</Text>}
    </Pressable>
  );
}

// A little drawn mark (star, heart, flower) scattered in the margins.
export function Doodle({ glyph, color = colors.rose, size = 20, tilt = 12, style }: {
  glyph: string; color?: string; size?: number; tilt?: number; style?: StyleProp<ViewStyle>;
}) {
  return <View aria-hidden pointerEvents="none" style={[{ transform: [{ rotate: tilt + 'deg' }] }, style]}>
    <Text style={{ color, fontSize: size, lineHeight: size * 1.2 }}>{glyph}</Text>
  </View>;
}

// The ragged bottom of a torn sheet. Put it last inside a note with no bottom padding.
export function Torn({ color = colors.background }: { color?: string }) {
  return <View aria-hidden style={{ height: 8, flexDirection: 'row', overflow: 'hidden' }}>
    {Array.from({ length: 64 }, (_, i) => <View key={i} style={{
      width: 11, height: 11, backgroundColor: color, marginRight: i % 3, marginTop: 2 + ((i * 7) % 4), transform: [{ rotate: '45deg' }],
    }} />)}
  </View>;
}

// Paper grain laid over the whole screen. First child of a screen.
export function Grain() {
  return <Image aria-hidden source={require('@/assets/images/paper.png')} resizeMode="repeat"
    style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} pointerEvents="none" />;
}

// Whatever is inside unfolds like a slip of paper when it appears.
export function Unfold({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const open = useValue(calm ? 1 : 0);
  useEffect(() => {
    Animated.timing(open, { toValue: 1, duration: 220, useNativeDriver: native }).start();
  }, [open]);
  return <Animated.View style={[style, {
    opacity: open,
    transform: [{ translateY: open.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) },
      { rotate: open.interpolate({ inputRange: [0, 1], outputRange: ['-1.5deg', '0deg'] }) }],
  }]}>{children}</Animated.View>;
}

// The wordmark: lowercase, hand-set letter by letter, a heart and a star for the dots.
const letters: [string, 'serif' | 'hand', number, number, string?][] = [
  ['t', 'serif', -7, 0], ['ı', 'hand', 3, 2, '♥'], ['d', 'serif', 4, -1], ['b', 'hand', -4, 1],
  ['ı', 'serif', 2, 0, '✦'], ['t', 'hand', -6, -2], ['s', 'serif', 7, 1],
];
export function Wordmark({ size = 44 }: { size?: number }) {
  return (
    <View accessibilityRole="header" accessibilityLabel="tidbits" style={{ alignSelf: 'flex-start' }}>
      <View aria-hidden style={{
        position: 'absolute', left: -4, right: -8, bottom: size * 0.16, height: size * 0.34,
        backgroundColor: colors.butter, opacity: 0.9, transform: [{ rotate: '-1.5deg' }],
      }} />
      <View aria-hidden style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        {letters.map(([char, face, tilt, drop, dot], i) => (
          <View key={i} style={{ transform: [{ rotate: tilt + 'deg' }], marginTop: drop * size * 0.04, alignItems: 'center' }}>
            {dot && <Text style={{
              position: 'absolute', top: size * (face === 'hand' ? 0.1 : -0.02), fontSize: size * 0.3, lineHeight: size * 0.34,
              color: dot === '♥' ? colors.accent : colors.sage,
            }}>{dot + '\uFE0E'}</Text>}
            <Text style={{
              fontFamily: face === 'serif' ? serif : hand, fontStyle: face === 'serif' ? 'italic' : 'normal',
              fontWeight: face === 'serif' ? '600' : '700', fontSize: face === 'serif' ? size : size * 1.12,
              lineHeight: size * 1.25, color: colors.ink, marginHorizontal: size * 0.035,
            }}>{char}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// The slogan, worded exactly.
export function Slogan() {
  return <Text style={{ fontFamily: serif, fontSize: 16, color: colors.ink }}>
    Know who they are, <Text style={{ fontStyle: 'italic' }}>not just what they post.</Text>
  </Text>;
}

// '2026-12-08' -> 'Dec 8'
export function shortDate(iso: string) {
  const date = new Date(iso + 'T00:00:00');
  return isNaN(date.getTime()) ? iso : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
