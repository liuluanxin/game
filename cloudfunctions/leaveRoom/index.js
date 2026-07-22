const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const roomId = event.roomId;
  if (!roomId) {
    return { ok: false, error: '缺少房间 ID' };
  }

  const res = await db.collection('rooms').doc(roomId).get();
  const room = res.data;
  if (!room) {
    return { ok: false, error: '房间不存在' };
  }

  const players = room.players || [];
  const inRoom = players.some((p) => p.openId === OPENID);
  if (!inRoom) {
    return { ok: true, left: true };
  }

  if (room.status === 'finished') {
    return { ok: true, left: true };
  }

  if (room.status === 'waiting') {
    if (players[0] && players[0].openId === OPENID) {
      await db.collection('rooms').doc(roomId).update({
        data: {
          status: 'finished',
          winner: null,
          turn: '',
          leftBy: OPENID,
        },
      });
    }
    return { ok: true, left: true };
  }

  const opponent = players.find((p) => p.openId !== OPENID);
  let secrets = {};
  try {
    const secretDoc = (await db.collection('room_secrets').doc(roomId).get()).data;
    secrets = secretDoc.secrets || {};
  } catch (e) {
    secrets = {};
  }

  await db.collection('rooms').doc(roomId).update({
    data: {
      status: 'finished',
      winner: opponent ? opponent.openId : null,
      turn: '',
      leftBy: OPENID,
      secrets,
    },
  });

  return { ok: true, left: true, winner: opponent ? opponent.openId : null };
};
