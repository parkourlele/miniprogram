const api = require('../../../utils/request');

Page({
  data: {
    sort: 'hot',
    list: [],
    total: 0,
    page: 1,
    loading: true,
    finished: false,
    loadStatus: 'hidden',
  },

  onLoad() {
    this.fetch(true);
  },

  async fetch(reset = false) {
    const page = reset ? 1 : this.data.page + 1;
    if (!reset && this.data.finished) return;

    this.setData({ loading: reset, loadStatus: reset ? 'hidden' : 'loading' });
    try {
      const res = await api.get(
        '/shares',
        { sort: this.data.sort, page, pageSize: 10 },
        { toast: false },
      );
      const list = res.list || [];
      const nextList = reset ? list : this.data.list.concat(list);
      const finished = nextList.length >= (res.total || 0) || list.length === 0;
      this.setData({
        list: nextList,
        total: res.total || 0,
        page,
        loading: false,
        finished,
        loadStatus: finished ? 'noMore' : 'hidden',
      });
    } catch (e) {
      this.setData({ loading: false, loadStatus: 'hidden' });
    }
  },

  onSortTap(e) {
    const sort = e.currentTarget.dataset.sort;
    if (sort === this.data.sort) return;
    this.setData({ sort, finished: false });
    this.fetch(true);
  },

  onPublish() {
    wx.navigateTo({ url: '/pages/share/publish/publish' });
  },

  onReachBottom() {
    if (!this.data.finished && !this.data.loading) this.fetch(false);
  },

  async onPullDownRefresh() {
    await this.fetch(true);
    wx.stopPullDownRefresh();
  },
});
