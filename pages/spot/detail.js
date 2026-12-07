const api = require('../../utils/request');
const auth = require('../../utils/auth');

Page({
  data: {
    id: 0,
    spot: null,
    images: [],
    loading: true,
    current: 0,
    shareSort: 'hot',
    shares: [],
    shareTotal: 0,
    sharePage: 1,
    shareFinished: false,
    shareLoading: false,
    shareStatus: 'hidden',
  },

  onLoad(options) {
    const id = Number(options.id) || 0;
    this.setData({ id });
    if (!id) {
      wx.showToast({ title: '景点不存在', icon: 'none' });
      return;
    }
    auth.ensureLogin().catch(() => {});
    this.fetchDetail();
    this.fetchShares(true);
  },

  async fetchDetail() {
    try {
      const spot = await api.get(`/spots/${this.data.id}`, {}, { toast: false });
      const images = (spot.images && spot.images.length) ? spot.images : (spot.cover ? [spot.cover] : []);
      this.setData({ spot, images, loading: false });
      wx.setNavigationBarTitle({ title: spot.name });
    } catch (e) {
      this.setData({ loading: false });
      wx.showToast({ title: '景点加载失败', icon: 'none' });
    }
  },

  async fetchShares(reset = false) {
    if (this.data.shareLoading) return;
    if (!reset && this.data.shareFinished) return;
    const page = reset ? 1 : this.data.sharePage + 1;

    this.setData({
      shareLoading: true,
      shareStatus: reset ? 'hidden' : 'loading',
    });

    try {
      const res = await api.get(
        '/shares',
        {
          spotId: this.data.id,
          sort: this.data.shareSort,
          page,
          pageSize: 8,
        },
        { toast: false },
      );
      const list = res.list || [];
      const nextList = reset ? list : this.data.shares.concat(list);
      const finished = nextList.length >= (res.total || 0) || list.length === 0;
      this.setData({
        shares: nextList,
        shareTotal: res.total || 0,
        sharePage: page,
        shareFinished: finished,
        shareStatus: finished && nextList.length ? 'noMore' : 'hidden',
        shareLoading: false,
      });
    } catch (e) {
      this.setData({ shareLoading: false, shareStatus: 'hidden' });
    }
  },

  onSwiperChange(e) {
    this.setData({ current: e.detail.current });
  },

  onPreview() {
    const urls = this.data.images;
    if (!urls.length) return;
    wx.previewImage({ current: urls[this.data.current] || urls[0], urls });
  },

  onNavigate() {
    const spot = this.data.spot;
    if (!spot) return;
    wx.openLocation({
      latitude: spot.lat,
      longitude: spot.lng,
      name: spot.name,
      address: spot.address || '',
      scale: 15,
    });
  },

  onCallPhone() {
    wx.showModal({
      title: '提示',
      content: '该景点暂未提供官方电话，可以在地图里查看联系方式',
      showCancel: false,
    });
  },

  onShareTab(e) {
    const sort = e.currentTarget.dataset.sort;
    if (sort === this.data.shareSort) return;
    this.setData({ shareSort: sort, shareFinished: false });
    this.fetchShares(true);
  },

  onPublish() {
    const spot = this.data.spot;
    if (!spot) return;
    wx.navigateTo({
      url: `/pages/share/publish/publish?spotId=${spot.id}&spotName=${encodeURIComponent(spot.name)}`,
    });
  },

  onMoreShares() {
    wx.navigateTo({ url: '/pages/share/list/list' });
  },

  onReachBottom() {
    this.fetchShares(false);
  },

  async onPullDownRefresh() {
    await this.fetchDetail();
    await this.fetchShares(true);
    wx.stopPullDownRefresh();
  },

  onShareAppMessage() {
    const spot = this.data.spot;
    return {
      title: spot ? `${spot.name} · 值得去的地方` : '旅迹',
      path: `/pages/spot/detail?id=${this.data.id}`,
      imageUrl: spot && spot.cover ? spot.cover : '',
    };
  },
});
