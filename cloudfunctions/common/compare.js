/**
 * 统计值与位置都相同的位数（hit）
 */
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

function getDigits(difficulty) {
  const map = { easy: 3, normal: 4, hard: 5 };
  if (!map[difficulty]) throw new Error('未知难度');
  return map[difficulty];
}

function isValidGuess(guess, digits) {
  return typeof guess === 'string' && guess.length === digits && /^\d+$/.test(guess);
}

function genRoomCode() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }
  return code;
}

module.exports = {
  compare,
  getDigits,
  isValidGuess,
  genRoomCode,
};
