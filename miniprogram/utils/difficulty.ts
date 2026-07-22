export type Difficulty = 'easy' | 'normal' | 'hard';

export interface DifficultyOption {
  key: Difficulty;
  label: string;
  digits: number;
  desc: string;
}

export const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  { key: 'easy', label: '简单', digits: 3, desc: '3 位数字' },
  { key: 'normal', label: '普通', digits: 4, desc: '4 位数字' },
  { key: 'hard', label: '困难', digits: 5, desc: '5 位数字' },
];

export function getDigits(difficulty: Difficulty): number {
  const found = DIFFICULTY_OPTIONS.find((d) => d.key === difficulty);
  if (!found) {
    throw new Error(`未知难度: ${difficulty}`);
  }
  return found.digits;
}

export function getDifficultyLabel(difficulty: Difficulty): string {
  return DIFFICULTY_OPTIONS.find((d) => d.key === difficulty)?.label ?? difficulty;
}

/** 生成固定长度秘密数字，允许重复与前导 0 */
export function generateSecret(digits: number): string {
  let result = '';
  for (let i = 0; i < digits; i++) {
    result += Math.floor(Math.random() * 10).toString();
  }
  return result;
}

export function isValidGuess(guess: string, digits: number): boolean {
  if (guess.length !== digits) return false;
  return /^\d+$/.test(guess);
}
