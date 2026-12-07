const app = getApp();

Component({
  options: { multipleSlots: false },
  properties: {
    title: { type: String, value: '' },
    showBack: { type: Boolean, value: true },
    /** 透明导航（覆盖在封面图上） */
    transparent: { type: Boolean, value: false },
    /** 文字颜色，透明模式下通常为 #fff */
    color: { type: String, value: '#1A1D1F' },
    /** 是否固定在顶部 */
    fixed: { type: Boolean, value: true },
    /** 是否预留占位高度（fixed 时页面需要占位） */
    placeholder: { type: Boolean, value: true },
  },
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    totalHeight: 64,
  },
  lifetimes: {
    attached() {
      const sys = (app && app.globalData.systemInfo) || {};
      const statusBarHeight = sys.statusBarHeight || 20;
      const navBarHeight = sys.navBarHeight || 44;
      this.setData({
        statusBarHeight,
        navBarHeight,
        totalHeight: statusBarHeight + navBarHeight,
      });
    },
  },
  methods: {
    onBack() {
      const pages = getCurrentPages();
      if (pages.length > 1) {
        wx.navigateBack();
      } else {
        wx.switchTab({ url: '/pages/index/index' });
      }
    },
  },
});
