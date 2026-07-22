import { getDifficultyLabel, type Difficulty } from '../../utils/difficulty';

interface ResultData {
  mode: 'single' | 'multi';
  win: boolean;
  secret?: string;
  secrets?: Record<string, string>;
  myOpenId?: string;
  opponentOpenId?: string;
  guessCount: number;
  difficulty: Difficulty;
  roomCode?: string;
  leftBy?: string;
}

Page({
  data: {
    mode: 'single' as 'single' | 'multi',
    win: true,
    title: '猜中了！',
    subtitle: '',
    secret: '',
    mySecret: '',
    oppSecret: '',
    guessCount: 0,
    difficultyLabel: '',
    roomCode: '',
    difficulty: 'normal' as Difficulty,
  },
  onLoad(query: Record<string, string | undefined>) {
    let parsed: ResultData = {
      mode: 'single',
      win: true,
      guessCount: 0,
      difficulty: 'normal',
    };
    try {
      if (query.data) {
        parsed = JSON.parse(decodeURIComponent(query.data)) as ResultData;
      }
    } catch (e) {
      console.error('parse result failed', e);
    }

    const difficulty = parsed.difficulty || 'normal';
    const win = !!parsed.win;
    let title = win ? '猜中了！' : '本局结束';
    let subtitle = '';

    if (parsed.mode === 'single') {
      title = '炸弹拆除！';
      subtitle = `共用了 ${parsed.guessCount} 次猜测`;
    } else {
      if (parsed.leftBy && parsed.leftBy === parsed.myOpenId) {
        title = '你离开了';
        subtitle = '本局判定为失败';
      } else if (parsed.leftBy && parsed.leftBy !== parsed.myOpenId) {
        title = '对方离开';
        subtitle = '你获得胜利';
      } else {
        title = win ? '你赢了！' : '对方先猜中了';
        subtitle = win
          ? `你用了 ${parsed.guessCount} 次猜中对方`
          : '下次抢先一步';
      }
    }

    const secrets = parsed.secrets || {};
    const myOpenId = parsed.myOpenId || '';
    const oppOpenId = parsed.opponentOpenId || '';
    let mySecret = myOpenId ? secrets[myOpenId] || '' : '';
    let oppSecret = oppOpenId ? secrets[oppOpenId] || '' : '';
    if (!oppSecret && myOpenId && secrets) {
      const otherKey = Object.keys(secrets).find((k) => k !== myOpenId);
      if (otherKey) oppSecret = secrets[otherKey];
    }

    this.setData({
      mode: parsed.mode,
      win: parsed.mode === 'multi' ? (parsed.leftBy && parsed.leftBy !== myOpenId ? true : win) : true,
      title,
      subtitle,
      secret: parsed.secret || '',
      mySecret,
      oppSecret,
      guessCount: parsed.guessCount || 0,
      difficultyLabel: getDifficultyLabel(difficulty),
      roomCode: parsed.roomCode || '',
      difficulty,
    });
  },
  again() {
    const { mode, difficulty } = this.data;
    if (mode === 'single') {
      wx.redirectTo({ url: `/pages/single/single?difficulty=${difficulty}` });
    } else {
      wx.redirectTo({ url: `/pages/multi/lobby/lobby?difficulty=${difficulty}` });
    }
  },
  goHome() {
    wx.reLaunch({ url: '/pages/index/index' });
  },
});
