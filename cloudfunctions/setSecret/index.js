const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

function isValidGuess(guess, digits) {
  return typeof guess === 'string' && guess.length === digits && /^\d+$/.test(guess);
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const roomId = event.roomId;
  const secret = String(event.secret || '');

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
    return { ok: false, error: '你不在该房间' };
  }
  if (room.status !== 'setting' && room.status !== 'waiting') {
    return { ok: false, error: '当前阶段不能设密' };
  }
  if (players.length < 2) {
    return { ok: false, error: '等待对手加入后再设密' };
  }
  if (!isValidGuess(secret, room.digits)) {
    return { ok: false, error: `请输入 ${room.digits} 位数字` };
  }
  if (room.ready && room.ready[OPENID]) {
    return { ok: false, error: '你已提交过秘密数字' };
  }

  // 秘密写入独立集合，不下发到 rooms
  let secretDoc;
  try {
    secretDoc = (await db.collection('room_secrets').doc(roomId).get()).data;
  } catch (e) {
    secretDoc = null;
  }
  if (!secretDoc) {
    await db.collection('room_secrets').doc(roomId).set({
      data: {
        roomId,
        secrets: { [OPENID]: secret },
        createdAt: Date.now(),
      },
    });
  } else {
    await db.collection('room_secrets').doc(roomId).update({
      data: {
        [`secrets.${OPENID}`]: secret,
      },
    });
  }

  const ready = Object.assign({}, room.ready || {}, { [OPENID]: true });
  const allReady = players.length === 2 && players.every((p) => ready[p.openId]);

  const update = {
    [`ready.${OPENID}`]: true,
  };

  if (allReady) {
    const h0 = (room.histories && room.histories[players[0].openId]) || [];
    const h1 = (room.histories && room.histories[players[1].openId]) || [];
    update.status = 'playing';
    update.turn = players[0].openId;
    update['histories.' + players[0].openId] = h0;
    update['histories.' + players[1].openId] = h1;
  } else if (room.status === 'waiting') {
    update.status = 'setting';
  }

  await db.collection('rooms').doc(roomId).update({ data: update });

  // 并发提交时可能双方都读到未就绪：再读一次做兜底开局
  if (!allReady) {
    const again = (await db.collection('rooms').doc(roomId).get()).data;
    const readyNow = again.ready || {};
    const both =
      (again.players || []).length === 2 &&
      again.players.every((p) => readyNow[p.openId]);
    if (both && again.status !== 'playing' && again.status !== 'finished') {
      await db.collection('rooms').doc(roomId).update({
        data: {
          status: 'playing',
          turn: again.players[0].openId,
        },
      });
      return { ok: true, allReady: true, status: 'playing' };
    }
  }

  return {
    ok: true,
    allReady,
    status: allReady ? 'playing' : 'setting',
  };
};
