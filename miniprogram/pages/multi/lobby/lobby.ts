import { callCloud, showError } from '../../../utils/cloud';
import {
  getDifficultyLabel,
  getDigits,
  type Difficulty,
} from '../../../utils/difficulty';
import { watchRoom, type RoomWatcher } from '../../../utils/roomWatch';
import type { RoomDoc } from '../../../utils/types';

Page({
  data: {
    difficulty: 'normal' as Difficulty,
    difficultyLabel: '普通',
    digits: 4,
    joinCode: '',
    roomCode: '',
    roomId: '',
    creating: false,
    joining: false,
  },
  watcher: null as RoomWatcher | null,
  onLoad(query: Record<string, string | undefined>) {
    const difficulty = (query.difficulty || 'normal') as Difficulty;
    this.setData({
      difficulty,
      difficultyLabel: getDifficultyLabel(difficulty),
      digits: getDigits(difficulty),
    });
  },
  onUnload() {
    this.watcher?.close();
    this.watcher = null;
  },
  onCodeInput(e: WechatMiniprogram.Input) {
    this.setData({ joinCode: (e.detail.value || '').replace(/\D/g, '').slice(0, 6) });
  },
  async onCreate() {
    if (this.data.creating) return;
    this.setData({ creating: true });
    try {
      const res = await callCloud<{
        ok: boolean;
        roomId: string;
        roomCode: string;
        openId?: string;
      }>('createRoom', {
        difficulty: this.data.difficulty,
        nickName: '房主',
      });
      if (res.openId) {
        wx.setStorageSync('openId', res.openId);
      }
      this.setData({
        roomId: res.roomId,
        roomCode: res.roomCode,
      });
      this.startWatch(res.roomId);
      wx.showToast({ title: '房间已创建', icon: 'success' });
    } catch (err) {
      showError(err, '创建失败');
    } finally {
      this.setData({ creating: false });
    }
  },
  async onJoin() {
    if (this.data.joining) return;
    const roomCode = this.data.joinCode;
    if (roomCode.length !== 6) return;
    this.setData({ joining: true });
    try {
      const res = await callCloud<{
        ok: boolean;
        roomId: string;
        roomCode: string;
        status: string;
        openId?: string;
      }>('joinRoom', {
        roomCode,
        nickName: '玩家',
      });
      if (res.openId) {
        wx.setStorageSync('openId', res.openId);
      }
      wx.redirectTo({
        url: `/pages/multi/setup/setup?roomId=${res.roomId}`,
      });
    } catch (err) {
      showError(err, '加入失败');
    } finally {
      this.setData({ joining: false });
    }
  },
  onCopy() {
    const { roomCode } = this.data;
    if (!roomCode) return;
    wx.setClipboardData({ data: roomCode });
  },
  startWatch(roomId: string) {
    this.watcher?.close();
    this.watcher = watchRoom(roomId, (room) => this.onRoomUpdate(room));
  },
  onRoomUpdate(room: RoomDoc) {
    if (room.status === 'setting' || room.status === 'playing') {
      this.watcher?.close();
      this.watcher = null;
      wx.redirectTo({
        url: `/pages/multi/setup/setup?roomId=${room._id}`,
      });
    }
    if (room.status === 'finished' && room.leftBy) {
      wx.showToast({ title: '房间已关闭', icon: 'none' });
    }
  },
});
