# 数字炸弹 · 微信小程序

提示规则：**只反馈「有几位数字的值与位置都正确」**（hit）。  
例：秘密 `8146`，猜 `8000` → 1；猜 `0860` → 0。

- **单人**：本地生成秘密 + 本地比对（无需云）
- **双人**：微信云开发（云函数 + 数据库 watch），互设密码、房间码加入、创建者先手

难度：简单 3 位 / 普通 4 位 / 困难 5 位；允许重复与前导 0。

---

## 目录结构

```
game/
  miniprogram/           # 小程序前端
    pages/               # 首页 / 单人 / 双人大厅·设密·对战 / 结算
    components/          # digit-pad、guess-history
    utils/               # compare、difficulty、cloud、auth…
  cloudfunctions/        # createRoom / joinRoom / setSecret / makeGuess / leaveRoom / login
  project.config.json
  README.md
```

---

## 在微信开发者工具中打开

1. 安装并打开 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. **导入项目**，目录选择本仓库根目录 `E:\2026\game`（或你的克隆路径）
3. AppID：填你的小程序 AppID（可用测试号）。`project.config.json` 里当前为 `touristappid`，请改成真实 AppID
4. 确认「详情 → 本地设置」中已勾选使用 TypeScript / 按需注入等与工程一致的选项（工程已配置 `useCompilerPlugins: typescript`）

---

## 开通云开发（双人模式必需）

1. 开发者工具顶部菜单：**云开发** → 开通
2. 创建环境，记下 **环境 ID**（形如 `cloud1-xxxxx`）
3. 打开 `miniprogram/app.ts`，把 `globalData.cloudEnvId` 改成你的环境 ID：

```ts
globalData: {
  cloudEnvId: '你的环境ID',
},
```

4. 在云开发控制台 → **数据库** 新建两个集合：

| 集合 | 权限建议 |
|------|----------|
| `rooms` | 所有用户可读，仅管理端可写 |
| `room_secrets` | **所有用户不可读写**（仅管理端） |

> 对战中的秘密数字只存在 `room_secrets`，不会出现在 `rooms` 的 watch 数据里；对局结束后云函数再把 `secrets` 写回 `rooms` 供结算揭晓。

5. （可选）为 `rooms.roomCode` 建普通索引，便于按房间码查询。

---

## 上传并部署云函数

在开发者工具中，对 `cloudfunctions` 下每个文件夹**右键 → 上传并部署：云端安装依赖**：

- `login`
- `createRoom`
- `joinRoom`
- `setSecret`
- `makeGuess`
- `leaveRoom`

全部部署成功后，真机/模拟器双人模式才可联调。

单人模式不依赖云函数，可先玩单人验证 UI。

---

## 自测清单

### 规则（compare）

| 秘密 | 猜测 | hit |
|------|------|-----|
| 8146 | 8000 | 1 |
| 8146 | 0860 | 0 |
| 8146 | 8146 | 4（胜利） |

可在工具 Console 中验证工具函数逻辑（或对照 `miniprogram/utils/selfCheck.ts`）。

### 单人

1. 首页选难度 → 单人推算  
2. 键盘输入满位后提交，历史显示 hit  
3. 全部命中后进入结算，展示秘密与次数  

### 双人（需两台模拟器或真机 + 云环境）

1. A 创建房间，复制 6 位房间码  
2. B 输入房间码加入 → 双方进入设密页  
3. 各自提交秘密后进入对战（A 先手）  
4. 轮流猜测；对方历史可见 hit，**看不到秘密**  
5. 先全部命中者获胜 → 结算揭晓双方秘密  
6. 离开：设密/对战中离开会结束对局（对战离开判负）  

---

## 手动步骤摘要（你需要做的）

1. 用微信开发者工具打开本项目  
2. 填写真实 **AppID**  
3. **开通云开发**并填写 **环境 ID** 到 `miniprogram/app.ts`  
4. 创建集合 `rooms`、`room_secrets` 并按上表设权限  
5. **上传部署**全部云函数  
6. 单人可先测；双人需两台设备/双开模拟器联调  

---

## 技术说明

- 反馈：**仅 hit**（值与位置都对），不是 1A2B  
- 秘密安全：对战中秘密在 `room_secrets`，仅云函数读写  
- 实时：客户端对 `rooms` 文档 `watch`  
- 轮次：`turn` 字段；云函数 `makeGuess` 校验轮次后再写历史与胜负  
