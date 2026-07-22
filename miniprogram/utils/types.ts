import type { Difficulty } from './difficulty';

export interface GuessRecord {
  guess: string;
  hit: number;
  at?: number;
}

export interface RoomPlayer {
  openId: string;
  nickName: string;
}

export type RoomStatus = 'waiting' | 'setting' | 'playing' | 'finished';

export interface RoomDoc {
  _id: string;
  roomCode: string;
  difficulty: Difficulty;
  digits: number;
  status: RoomStatus;
  players: RoomPlayer[];
  ready: Record<string, boolean>;
  turn: string;
  histories: Record<string, GuessRecord[]>;
  winner: string | null;
  leftBy?: string;
  createdAt: number;
  expireAt: number;
  /** 结算后才对客户端可见 */
  secrets?: Record<string, string>;
}

export interface ResultPayload {
  mode: 'single' | 'multi';
  win: boolean;
  secret?: string;
  secrets?: Record<string, string>;
  myOpenId?: string;
  opponentOpenId?: string;
  guessCount: number;
  difficulty: Difficulty;
  roomCode?: string;
  winnerNick?: string;
  loserNick?: string;
}
