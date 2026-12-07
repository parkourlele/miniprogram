const api = require('../../utils/request');
const auth = require('../../utils/auth');
const { timeAgo, formatCount } = require('../../utils/util');

const app = getApp();

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    user: null,
    logged: false,
    avatarInitial: '旅',
    likeTotal: 0,
    shares: [],
    page: 1,
    finished: false,
    loading: true,
    loadStatus: 'hidden',
  },

  onLoad() {
    const sys = (app && app.globalData.systemInfo) || {};
    this.setData({
      statusBarHeight: sys.statusBarHeight || 20,
      navBarHeight: sys.navBarHeight || 44,
    });
  },

  onShow() {
    this.loadProfile();
    this.fetchShares(true);
  },

  async loadProfile() {
    try {
      const user = await auth.fetchProfile();
      this.setData({
        user,
        logged: true,
        avatarInitial: (user.nickname || '旅').slice(0, 1),
      });
    } catch (e) {
      const cached = api.getUser();
      this.setData({ user: cached, logged: !!cached });
    }
  },

  async fetchShares(reset = false) {
    const page = reset ? 1 : this.data.page + 1;
    if (!reset && this.data.finished) return;
    this.setData({ loading: reset, loadStatus: reset ? 'hidden' : 'loading' });

    try {
      const res = await api.get(
        '/shares/mine',
        { page, pageSize: 10 },
        { toast: false },
      );
      const rows = (res.list || []).map((s) => ({
        ...s,
        timeText: timeAgo(s.createdAt),
        likeText: formatCount(s.likeCount || 0),
      }));
      const nextList = reset ? rows : this.data.shares.concat(rows);
      const likeTotal = nextList.reduce((sum, s) => sum + (s.likeCount || 0), 0);
      const finished = nextList.length >= (res.total || 0) || rows.length === 0;
      this.setData({
        shares: nextList,
        likeTotal,
        page,
        loading: false,
        finished,
        loadStatus: finished && nextList.length ? 'noMore' : 'hidden',
      });
    } catch (e) {
      this.setData({ loading: false, loadStatus: 'hidden' });
    }
  },

  /* ---------------- 交互 ---------------- */
  onEditNickname() {
    if (!this.data.logged) {
      this.onLogin();
      return;
    }
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '输入新昵称（20 字以内）',
      success: async (res) => {
        if (!res.confirm) return;
        const nickname = (res.content || '').trim();
        if (!nickname) return;
        try {
          await auth.updateProfile({ nickname: nickname.slice(0, 20) });
          this.setData({
            'user.nickname': nickname.slice(0, 20),
            avatarInitial: nickname.slice(0, 1),
          });
          wx.showToast({ title: '已更新', icon: 'success' });
        } catch (e) {
          // 请求层已提示
        }
      },
    });
  },

  async onLogin() {
    try {
      const data = await auth.login();
      this.setData({
        user: data.user,
        logged: true,
        avatarInitial: (data.user.nickname || '旅').slice(0, 1),
      });
      this.fetchShares(true);
    } catch (e) {
      wx.showToast({ title: '登录失败', icon: 'none' });
    }
  },

  onShareTap(e) {
    const id = e.currentTarget.dataset.id;
    const spotId = e.currentTarget.dataset.spot;
    if (spotId) wx.navigateTo({ url: `/pages/spot/detail?id=${spotId}` });
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除这条分享？',
      content: '删除后不会出现在景点页',
      confirmColor: '#e5484d',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await api.del(`/shares/${id}`);
          this.setData({
            shares: this.data.shares.filter((s) => s.id !== id),
          });
          this.loadProfile();
          wx.showToast({ title: '已删除', icon: 'success' });
        } catch (e2) {
          // 已提示
        }
      },
    });
  },

  onClearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '将清除本地缓存的登录状态与城市选择，确定继续？',
      success: (res) => {
        if (!res.confirm) return;
        wx.clearStorageSync();
        this.setData({ user: null, logged: false, shares: [], likeTotal: 0 });
        wx.showToast({ title: '已清除', icon: 'success' });
      },
    });
  },

  onAbout() {
    wx.showModal({
      title: '关于旅迹',
      content: '旅迹 · 收集全国好去处，记录驴友真实体验。\n发现值得去的地方，从这里开始。',
      showCancel: false,
      confirmText: '知道了',
    });
  },

  onLogout() {
    auth.logout();
    this.setData({ user: null, logged: false, shares: [], likeTotal: 0 });
    wx.showToast({ title: '已退出登录', icon: 'none' });
  },

  onReachBottom() {
    if (this.data.logged && !this.data.finished) this.fetchShares(false);
  },
});
