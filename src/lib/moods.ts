export const composerMoods = ['happy', 'cozy', 'nostalgic', 'energized', 'calm', 'sad', 'excited', 'grateful'] as const;

const emojis: Record<string,string> = {
  happy:'😊', cozy:'🧸', nostalgic:'🥹', energized:'⚡', calm:'🌿', sad:'🌧', excited:'🤩', grateful:'🙏',
  satisfied:'😌', warm:'☀️', thrilled:'🎉', peaceful:'🕊️', tired:'😴', amused:'😆', bored:'😐',
  content:'🙂', curious:'🤔', loved:'🥰', hopeful:'🌱', angry:'😠', anxious:'😟', proud:'🥲',
};

export function moodLabel(raw: string) {
  const mood = raw.trim().toLowerCase();
  return mood ? `${emojis[mood] ?? '💭'} feeling ${mood}` : '';
}
