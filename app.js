const auth = require('./utils/auth');

App({
  globalData: {
    token: '',
    userInfo: null,
    /** 当前选中的城市 { id, name, province } */
    city: null,
    /** 当前定位 { latitude, longitude } */
    location: null,
    /** 胶囊按钮 / 状态栏信息，供自定义导航栏使用 */
    systemInfo: {
      statusBarHeight: 20,
      navBarHeight: 44,
      windowWidth: 375,
    },
  },

  onLaunch() {
    this.initSystemInfo();
    // 恢复上次选择的城市
    const cachedCity = wx.getStorageSync('lvji_city');
    if (cachedCity && cachedCity.id) {
      this.globalData.city = cachedCity;
    }
    // 静默登录，失败不影响浏览
    auth.ensureLogin().catch(() => {});
  },

  /** 计算状态栏与导航栏高度，供自定义导航栏组件使用 */
  initSystemInfo() {
    try {
      const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const menuRect = wx.getMenuButtonBoundingClientRect();
      const statusBarHeight = windowInfo.statusBarHeight || 20;
      // 导航栏高度 = 胶囊上下留白 * 2 + 胶囊高度
      const navBarHeight =
        (menuRect.top - statusBarHeight) * 2 + menuRect.height || 44;
      this.globalData.systemInfo = {
        statusBarHeight,
        navBarHeight,
        windowWidth: windowInfo.windowWidth || 375,
        menuButtonRight: windowInfo.windowWidth - menuRect.right,
      };
    } catch (e) {
      // 兜底默认值
    }
  },
});
