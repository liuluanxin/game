const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const DIGITS = { easy: 3, normal: 4, hard: 5 };

function genRoomCode() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }
  return code;
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const difficulty = event.difficulty || 'normal';
  const nickName = (event.nickName || '房主').slice(0, 20);
  const digits = DIGITS[difficulty];
  if (!digits) {
    return { ok: false, error: '未知难度' };
  }

  const now = Date.now();
  const expireAt = now + 24 * 60 * 60 * 1000;
  let roomCode = '';
  let created = null;

  for (let attempt = 0; attempt < 8; attempt++) {
    roomCode = genRoomCode();
    const exists = await db
      .collection('rooms')
      .where({ roomCode, status: _.neq('finished') })
      .limit(1)
      .get();
    if (exists.data.length) continue;

    // rooms 文档不含 secrets，避免 watch 泄露
    const doc = {
      roomCode,
      difficulty,
      digits,
      status: 'waiting',
      players: [{ openId: OPENID, nickName }],
      ready: {},
      turn: OPENID,
      histories: {},
      winner: null,
      createdAt: now,
      expireAt,
    };
    created = await db.collection('rooms').add({ data: doc });
    await db.collection('room_secrets').doc(created._id).set({
      data: {
        roomId: created._id,
        secrets: {},
        createdAt: now,
      },
    });
    break;
  }

  if (!created) {
    return { ok: false, error: '房间码生成失败，请重试' };
  }

  return {
    ok: true,
    roomId: created._id,
    roomCode,
    digits,
    difficulty,
    openId: OPENID,
  };
};
