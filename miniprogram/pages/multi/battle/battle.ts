import { getOpenId } from '../../../utils/auth';
import { callCloud, showError } from '../../../utils/cloud';
import { getDifficultyLabel, type Difficulty } from '../../../utils/difficulty';
import { watchRoom, type RoomWatcher } from '../../../utils/roomWatch';
import type { GuessRecord, RoomDoc } from '../../../utils/types';

Page({
  data: {
    roomId: '',
    digits: 4,
    difficulty: 'normal' as Difficulty,
    difficultyLabel: '普通',
    myOpenId: '',
    opponentName: '对手',
    opponentOpenId: '',
    myTurn: false,
    input: '',
    myHistory: [] as GuessRecord[],
    oppHistory: [] as GuessRecord[],
    finished: false,
    submitting: false,
  },
  watcher: null as RoomWatcher | null,
  navigated: false,
  async onLoad(query: Record<string, string | undefined>) {
    const roomId = query.roomId || '';
    if (!roomId) {
      wx.showToast({ title: '缺少房间', icon: 'none' });
      return;
    }
    this.setData({ roomId });
    try {
      const openId = await getOpenId();
      this.setData({ myOpenId: openId });
      this.startWatch(roomId);
    } catch (err) {
      showError(err, '登录失败');
    }
  },
  onUnload() {
    this.watcher?.close();
    this.watcher = null;
  },
  startWatch(roomId: string) {
    this.watcher?.close();
    this.watcher = watchRoom(
      roomId,
      (room) => this.onRoomUpdate(room),
      (err) => showError(err, '同步失败'),
    );
  },
  onRoomUpdate(room: RoomDoc) {
    const myOpenId = this.data.myOpenId;
    const opp = (room.players || []).find((p) => p.openId !== myOpenId);
    const myHistory = [...(room.histories?.[myOpenId] || [])].reverse();
    const oppHistory = opp
      ? [...(room.histories?.[opp.openId] || [])].reverse()
      : [];

    this.setData({
      digits: room.digits,
      difficulty: room.difficulty,
      difficultyLabel: getDifficultyLabel(room.difficulty),
      opponentName: opp?.nickName || '对手',
      opponentOpenId: opp?.openId || '',
      myTurn: room.status === 'playing' && room.turn === myOpenId,
      myHistory,
      oppHistory,
      finished: room.status === 'finished',
    });

    if (room.status === 'finished' && !this.navigated) {
      this.navigated = true;
      this.goResult(room);
    }
  },
  onPadChange(e: WechatMiniprogram.CustomEvent<{ value: string }>) {
    this.setData({ input: e.detail.value });
  },
  async onSubmit() {
    const { myTurn, input, digits, roomId, submitting, finished } = this.data;
    if (!myTurn || submitting || finished) return;
    if (input.length !== digits) {
      wx.showToast({ title: `请输入 ${digits} 位`, icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    try {
      const res = await callCloud<{ hit: number; win: boolean }>('makeGuess', {
        roomId,
        guess: input,
      });
      this.setData({ input: '' });
      if (!res.win) {
        wx.showToast({ title: `命中 ${res.hit}`, icon: 'none' });
      }
    } catch (err) {
      showError(err, '猜测失败');
    } finally {
      this.setData({ submitting: false });
    }
  },
  async onLeave() {
    const ok = await new Promise<boolean>((resolve) => {
      wx.showModal({
        title: '离开对局',
        content: '离开将判定你失败，确认吗？',
        success: (r) => resolve(!!r.confirm),
      });
    });
    if (!ok) return;
    try {
      await callCloud('leaveRoom', { roomId: this.data.roomId });
    } catch (err) {
      showError(err, '离开失败');
    }
  },
  goResult(room: RoomDoc) {
    const myOpenId = this.data.myOpenId;
    const opp = (room.players || []).find((p) => p.openId !== myOpenId);
    const win = room.winner === myOpenId;
    const myHist = room.histories?.[myOpenId] || [];
    const payload = encodeURIComponent(
      JSON.stringify({
        mode: 'multi',
        win,
        secrets: room.secrets || {},
        myOpenId,
        opponentOpenId: opp?.openId,
        guessCount: myHist.length,
        difficulty: room.difficulty,
        roomCode: room.roomCode,
        winnerNick: (room.players || []).find((p) => p.openId === room.winner)?.nickName,
        leftBy: room.leftBy,
      }),
    );
    this.watcher?.close();
    wx.redirectTo({ url: `/pages/result/result?data=${payload}` });
  },
});
