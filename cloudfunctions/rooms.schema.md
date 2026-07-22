# 云数据库模型

## 集合 `rooms`（客户端可 watch）

权限建议（联调）：**所有用户可读，仅管理端可写**。

| 字段 | 类型 | 说明 |
|------|------|------|
| roomCode | string | 6 位房间码 |
| difficulty | string | easy / normal / hard |
| digits | number | 3 / 4 / 5 |
| status | string | waiting → setting → playing → finished |
| players | array | `[{ openId, nickName }]`，最多 2 人 |
| ready | object | `{ [openId]: boolean }` |
| turn | string | 当前应猜的 openId |
| histories | object | `{ [openId]: [{ guess, hit, at }] }` |
| winner | string \| null | 胜利者 openId |
| leftBy | string | 可选，离开者 openId |
| secrets | object | **仅 finished 后写入**，用于结算揭晓 |
| createdAt | number | 创建时间戳 |
| expireAt | number | 过期时间戳（默认 24h） |

索引建议：`roomCode`、`createdAt`。

## 集合 `room_secrets`（仅云函数读写）

权限：**所有用户不可读写**（仅管理端）。

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | string | 与 rooms 文档 `_id` 相同 |
| roomId | string | 房间 ID |
| secrets | object | `{ [openId]: "8146" }` |
| createdAt | number | 创建时间 |

对战过程中秘密只存在于此集合；猜中或离开导致结束时，云函数再把 `secrets` 写回 `rooms` 供结算页展示。
