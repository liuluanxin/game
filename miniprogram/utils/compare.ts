/**
 * 统计值与位置都相同的位数（hit）。
 * 例：compare("8146", "8000") → 1；compare("8146", "0860") → 0
 */
export function compare(secret: string, guess: string): number {
  if (secret.length !== guess.length) {
    throw new Error('长度不一致');
  }
  let hit = 0;
  for (let i = 0; i < secret.length; i++) {
    if (secret[i] === guess[i]) {
      hit += 1;
    }
  }
  return hit;
}

export function isWin(secret: string, guess: string): boolean {
  return compare(secret, guess) === secret.length;
}
