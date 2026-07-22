/**
 * 核心规则自测（可在开发者工具 Console 中 require 后调用，或对照阅读）
 * 规则：只统计值与位置都正确的位数
 */
import { compare } from './compare';
import { generateSecret, getDigits, isValidGuess } from './difficulty';

export function runSelfCheck(): { passed: number; failed: string[] } {
  const failed: string[] = [];
  const cases: Array<[string, string, number]> = [
    ['8146', '8000', 1],
    ['8146', '0860', 0],
    ['8146', '8146', 4],
    ['000', '000', 3],
    ['123', '321', 1], // 中间位 2 命中
    ['1122', '1111', 2],
  ];

  cases.forEach(([secret, guess, expected], i) => {
    const hit = compare(secret, guess);
    if (hit !== expected) {
      failed.push(`case${i}: ${secret} vs ${guess} expect ${expected} got ${hit}`);
    }
  });

  if (getDigits('easy') !== 3) failed.push('easy digits');
  if (getDigits('normal') !== 4) failed.push('normal digits');
  if (getDigits('hard') !== 5) failed.push('hard digits');

  const s = generateSecret(4);
  if (s.length !== 4 || !/^\d+$/.test(s)) failed.push('generateSecret');
  if (!isValidGuess('0860', 4)) failed.push('leading zero valid');
  if (isValidGuess('86', 4)) failed.push('short guess invalid');

  return { passed: cases.length + 6 - failed.length, failed };
}
