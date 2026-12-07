const api = require('../../utils/request');
const loc = require('../../utils/location');
const { debounce } = require('../../utils/util');
const config = require('../../config/index');

const CATEGORIES = ['全部', '山水', '古镇', '海岛', '城市地标', '历史古迹', '园林', '雪山大漠', '主题乐园'];

Page({
  data: {
    city: { id: 0, name: '全国' },
    keyword: '',
    focus: false,
    categories: CATEGORIES,
    category: '全部',
    sort: 'heat',
    list: [],
    total: 0,
    page: 1,
    pageSize: config.pageSize,
    loading: true,
    finished: false,
    loadStatus: 'hidden',
  },

  onLoad(options) {
    const city = options.cityId
      ? { id: Number(options.cityId), name: options.cityName || '已选城市' }
      : loc.getCurrentCity();
    this.setData({ city, focus: options.focus === '1' });
    this.queryKeyword = debounce(this.onSearchConfirm.bind(this), 400);
    this.fetch(true);
  },

  onShow() {
    const city = loc.getCurrentCity();
    if (city && city.id !== this.data.city.id) {
      this.setData({ city });
      this.fetch(true);
    }
  },

  /* ---------------- 数据 ---------------- */
  async fetch(reset = false) {
    const page = reset ? 1 : this.data.page + 1;
    if (!reset && this.data.finished) return;

    this.setData({
      loading: reset,
      loadStatus: reset ? 'hidden' : 'loading',
    });

    try {
      const res = await api.get(
        '/spots',
        {
          page,
          pageSize: this.data.pageSize,
          cityId: this.data.city.id || undefined,
          keyword: this.data.keyword || undefined,
          category: this.data.category === '全部' ? undefined : this.data.category,
          sort: this.data.sort,
        },
        { toast: false },
      );

      const list = res.list || [];
      const nextList = reset ? list : this.data.list.concat(list);
      const finished = nextList.length >= res.total || list.length === 0;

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
      wx.showToast({ title: '加载失败，稍后重试', icon: 'none' });
    }
  },

  /* ---------------- 交互 ---------------- */
  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value });
    this.queryKeyword();
  },

  onSearchConfirm() {
    this.fetch(true);
  },

  onClearKeyword() {
    this.setData({ keyword: '' });
    this.fetch(true);
  },

  onCategoryTap(e) {
    const category = e.currentTarget.dataset.category;
    if (category === this.data.category) return;
    this.setData({ category });
    this.fetch(true);
  },

  onSortTap(e) {
    const sort = e.currentTarget.dataset.sort;
    if (sort === this.data.sort) return;
    this.setData({ sort });
    this.fetch(true);
  },

  onChooseCity() {
    wx.navigateTo({ url: '/pages/city/city' });
  },

  onReachBottom() {
    if (this.data.finished || this.data.loading) return;
    this.fetch(false);
  },

  async onPullDownRefresh() {
    await this.fetch(true);
    wx.stopPullDownRefresh();
  },
});
