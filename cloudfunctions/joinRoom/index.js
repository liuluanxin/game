const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const roomCode = String(event.roomCode || '').trim();
  const nickName = (event.nickName || '玩家').slice(0, 20);

  if (!/^\d{6}$/.test(roomCode)) {
    return { ok: false, error: '请输入 6 位房间码' };
  }

  const res = await db
    .collection('rooms')
    .where({
      roomCode,
      status: _.neq('finished'),
    })
    .limit(1)
    .get();

  if (!res.data.length) {
    return { ok: false, error: '房间不存在或已结束' };
  }

  const room = res.data[0];
  if (room.expireAt && room.expireAt < Date.now()) {
    return { ok: false, error: '房间已过期' };
  }

  const already = (room.players || []).find((p) => p.openId === OPENID);
  if (already) {
    return {
      ok: true,
      roomId: room._id,
      roomCode: room.roomCode,
      status: room.status,
      digits: room.digits,
      difficulty: room.difficulty,
      openId: OPENID,
    };
  }

  if ((room.players || []).length >= 2) {
    return { ok: false, error: '房间已满' };
  }
  if (room.status !== 'waiting') {
    return { ok: false, error: '房间当前不可加入' };
  }

  const hostId = room.players[0].openId;

  await db.collection('rooms').doc(room._id).update({
    data: {
      players: _.push({ openId: OPENID, nickName }),
      status: 'setting',
      [`histories.${hostId}`]: [],
      [`histories.${OPENID}`]: [],
      [`ready.${hostId}`]: false,
      [`ready.${OPENID}`]: false,
    },
  });

  return {
    ok: true,
    roomId: room._id,
    roomCode: room.roomCode,
    status: 'setting',
    digits: room.digits,
    difficulty: room.difficulty,
    openId: OPENID,
  };
};
