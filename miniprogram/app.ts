App<IAppOption>({
  globalData: {
    /** 开通云开发后填入环境 ID，例如 cloud1-xxx；留空则使用默认环境 */
    cloudEnvId: '',
  },
  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库以使用云能力');
      return;
    }
    const env = this.globalData.cloudEnvId;
    if (env) {
      wx.cloud.init({ env, traceUser: true });
    } else {
      wx.cloud.init({ traceUser: true });
    }
  },
});
