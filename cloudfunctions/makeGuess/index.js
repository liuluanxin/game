const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

function compare(secret, guess) {
  if (secret.length !== guess.length) {
    throw new Error('长度不一致');
  }
  let hit = 0;
  for (let i = 0; i < secret.length; i++) {
    if (secret[i] === guess[i]) hit += 1;
  }
  return hit;
}

function isValidGuess(guess, digits) {
  return typeof guess === 'string' && guess.length === digits && /^\d+$/.test(guess);
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const roomId = event.roomId;
  const guess = String(event.guess || '');

  if (!roomId) {
    return { ok: false, error: '缺少房间 ID' };
  }

  const res = await db.collection('rooms').doc(roomId).get();
  const room = res.data;
  if (!room) {
    return { ok: false, error: '房间不存在' };
  }
  if (room.status !== 'playing') {
    return { ok: false, error: '对局未开始或已结束' };
  }
  if (room.turn !== OPENID) {
    return { ok: false, error: '还没轮到你' };
  }
  if (!isValidGuess(guess, room.digits)) {
    return { ok: false, error: `请输入 ${room.digits} 位数字` };
  }

  const players = room.players || [];
  const opponent = players.find((p) => p.openId !== OPENID);
  if (!opponent) {
    return { ok: false, error: '对手不存在' };
  }

  let secretDoc;
  try {
    secretDoc = (await db.collection('room_secrets').doc(roomId).get()).data;
  } catch (e) {
    return { ok: false, error: '秘密数据缺失' };
  }
  const secret = (secretDoc.secrets || {})[opponent.openId];
  if (!secret) {
    return { ok: false, error: '对手尚未设定秘密' };
  }

  const hit = compare(secret, guess);
  const record = { guess, hit, at: Date.now() };
  const win = hit === room.digits;

  const update = {
    [`histories.${OPENID}`]: _.push(record),
  };

  if (win) {
    update.status = 'finished';
    update.winner = OPENID;
    update.turn = '';
    // 结算时揭晓双方秘密
    update.secrets = secretDoc.secrets || {};
  } else {
    update.turn = opponent.openId;
  }

  await db.collection('rooms').doc(roomId).update({ data: update });

  return {
    ok: true,
    hit,
    win,
    guess,
  };
};
