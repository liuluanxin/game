/** 调用云函数并统一错误提示 */
export async function callCloud<T = Record<string, unknown>>(
  name: string,
  data: Record<string, unknown> = {},
): Promise<T> {
  try {
    const res = await wx.cloud.callFunction({ name, data });
    const result = res.result as { ok?: boolean; error?: string } & T;
    if (result && result.ok === false) {
      throw new Error(result.error || '云函数执行失败');
    }
    return result as T;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(message);
  }
}

export function showError(err: unknown, fallback = '操作失败') {
  const message = err instanceof Error ? err.message : fallback;
  wx.showToast({ title: message, icon: 'none', duration: 2500 });
}
