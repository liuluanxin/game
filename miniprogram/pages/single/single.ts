import { compare } from '../../utils/compare';
import {
  generateSecret,
  getDifficultyLabel,
  getDigits,
  isValidGuess,
  type Difficulty,
} from '../../utils/difficulty';
import type { GuessRecord } from '../../utils/types';

Page({
  data: {
    difficulty: 'normal' as Difficulty,
    difficultyLabel: '普通',
    digits: 4,
    secret: '',
    input: '',
    history: [] as GuessRecord[],
    finished: false,
    submitting: false,
  },
  onLoad(query: Record<string, string | undefined>) {
    const difficulty = (query.difficulty || 'normal') as Difficulty;
    const digits = getDigits(difficulty);
    const secret = generateSecret(digits);
    this.setData({
      difficulty,
      difficultyLabel: getDifficultyLabel(difficulty),
      digits,
      secret,
      input: '',
      history: [],
      finished: false,
    });
  },
  onPadChange(e: WechatMiniprogram.CustomEvent<{ value: string }>) {
    this.setData({ input: e.detail.value });
  },
  onSubmit() {
    const { input, digits, secret, history, finished, submitting } = this.data;
    if (finished || submitting) return;
    if (!isValidGuess(input, digits)) {
      wx.showToast({ title: `请输入 ${digits} 位数字`, icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    const hit = compare(secret, input);
    const next: GuessRecord[] = [{ guess: input, hit, at: Date.now() }, ...history];
    const win = hit === digits;
    this.setData({
      history: next,
      input: '',
      finished: win,
      submitting: false,
    });
    if (win) {
      const payload = encodeURIComponent(
        JSON.stringify({
          mode: 'single',
          win: true,
          secret,
          guessCount: next.length,
          difficulty: this.data.difficulty,
        }),
      );
      setTimeout(() => {
        wx.redirectTo({ url: `/pages/result/result?data=${payload}` });
      }, 400);
    }
  },
});
