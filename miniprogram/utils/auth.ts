let cachedOpenId = '';

export async function getOpenId(): Promise<string> {
  if (cachedOpenId) return cachedOpenId;
  const stored = wx.getStorageSync('openId') as string;
  if (stored) {
    cachedOpenId = stored;
    return stored;
  }
  const res = await wx.cloud.callFunction({ name: 'login' });
  const result = res.result as { ok?: boolean; openId?: string; error?: string };
  if (!result?.openId) {
    throw new Error(result?.error || '获取用户身份失败');
  }
  cachedOpenId = result.openId;
  wx.setStorageSync('openId', result.openId);
  return result.openId;
}
