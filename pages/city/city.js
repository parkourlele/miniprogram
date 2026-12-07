const api = require('../../utils/request');
const loc = require('../../utils/location');
const { debounce } = require('../../utils/util');

Page({
  data: {
    keyword: '',
    hot: [],
    groups: [],
    all: [],
    current: {},
    /** 全国选项：不限定城市，按全国热度推荐 */
    national: { id: 0, name: '全国', province: '全国景点', spotCount: 0 },
    loading: true,
  },

  onLoad() {
    this.setData({ current: loc.getCurrentCity() });
    this.doFilter = debounce(this.applyFilter.bind(this), 200);
    this.fetch();
  },

  async fetch() {
    try {
      const cities = await api.get('/cities', {}, { toast: false });
      const all = cities || [];
      this.setData({
        all,
        hot: all.filter((c) => c.isHot),
        loading: false,
      });
      this.applyFilter();
    } catch (e) {
      this.setData({ loading: false });
    }
  },

  /** 关键词过滤 + 按拼音首字母分组 */
  applyFilter() {
    const keyword = (this.data.keyword || '').trim().toLowerCase();
    const list = keyword
      ? this.data.all.filter(
          (c) =>
            c.name.indexOf(keyword) > -1 ||
            (c.pinyin || '').toLowerCase().indexOf(keyword) > -1 ||
            (c.province || '').indexOf(keyword) > -1,
        )
      : this.data.all;

    const map = {};
    list.forEach((city) => {
      const letter = ((city.pinyin || city.name)[0] || 'Z').toUpperCase();
      if (!map[letter]) map[letter] = [];
      map[letter].push(city);
    });

    const groups = Object.keys(map)
      .sort()
      .map((letter) => ({ letter, cities: map[letter].sort((a, b) => b.heat - a.heat) }));

    this.setData({ groups });
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value });
    this.doFilter();
  },

  onClear() {
    this.setData({ keyword: '' });
    this.applyFilter();
  },

  onSelect(e) {
    const city = e.currentTarget.dataset.city;
    if (!city) return;
    loc.setCurrentCity(city);
    wx.navigateBack({
      fail: () => wx.switchTab({ url: '/pages/index/index' }),
    });
  },
});
