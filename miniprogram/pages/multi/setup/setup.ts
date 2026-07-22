import { getOpenId } from '../../../utils/auth';
import { callCloud, showError } from '../../../utils/cloud';
import { watchRoom, type RoomWatcher } from '../../../utils/roomWatch';
import type { RoomDoc } from '../../../utils/types';

Page({
  data: {
    roomId: '',
    digits: 4,
    input: '',
    myOpenId: '',
    myReady: false,
    oppReady: false,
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
      showError(err, '登录失败，请检查云开发');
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
    const players = room.players || [];
    const opp = players.find((p) => p.openId !== myOpenId);
    this.setData({
      digits: room.digits,
      myReady: !!(myOpenId && room.ready && room.ready[myOpenId]),
      oppReady: !!(opp && room.ready && room.ready[opp.openId]),
    });

    if (room.status === 'playing' && !this.navigated) {
      this.navigated = true;
      this.watcher?.close();
      wx.redirectTo({
        url: `/pages/multi/battle/battle?roomId=${room._id}`,
      });
      return;
    }
    if (room.status === 'finished' && !this.navigated) {
      this.navigated = true;
      this.goResult(room);
    }
  },
  onPadChange(e: WechatMiniprogram.CustomEvent<{ value: string }>) {
    this.setData({ input: e.detail.value });
  },
  async onSubmit() {
    const { input, digits, roomId, myReady, submitting } = this.data;
    if (myReady || submitting) return;
    if (input.length !== digits) {
      wx.showToast({ title: `请输入 ${digits} 位`, icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    try {
      await callCloud('setSecret', { roomId, secret: input });
      this.setData({ myReady: true, input: '' });
      wx.showToast({ title: '已提交', icon: 'success' });
    } catch (err) {
      showError(err, '提交失败');
    } finally {
      this.setData({ submitting: false });
    }
  },
  async onLeave() {
    const { roomId } = this.data;
    try {
      await callCloud('leaveRoom', { roomId });
    } catch (err) {
      // 仍返回
    }
    this.watcher?.close();
    wx.reLaunch({ url: '/pages/index/index' });
  },
  goResult(room: RoomDoc) {
    const myOpenId = this.data.myOpenId;
    const win = room.winner === myOpenId;
    const payload = encodeURIComponent(
      JSON.stringify({
        mode: 'multi',
        win,
        secrets: room.secrets || {},
        myOpenId,
        guessCount: (room.histories?.[myOpenId] || []).length,
        difficulty: room.difficulty,
        roomCode: room.roomCode,
      }),
    );
    wx.redirectTo({ url: `/pages/result/result?data=${payload}` });
  },
});
