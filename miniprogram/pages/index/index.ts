import { DIFFICULTY_OPTIONS, type Difficulty } from '../../utils/difficulty';

Page({
  data: {
    difficulties: DIFFICULTY_OPTIONS,
    difficulty: 'normal' as Difficulty,
  },
  onSelectDifficulty(e: WechatMiniprogram.TouchEvent) {
    const key = e.currentTarget.dataset.key as Difficulty;
    this.setData({ difficulty: key });
  },
  goSingle() {
    const { difficulty } = this.data;
    wx.navigateTo({
      url: `/pages/single/single?difficulty=${difficulty}`,
    });
  },
  goMulti() {
    const { difficulty } = this.data;
    wx.navigateTo({
      url: `/pages/multi/lobby/lobby?difficulty=${difficulty}`,
    });
  },
});
