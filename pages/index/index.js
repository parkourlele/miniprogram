const api = require('../../utils/request');
const auth = require('../../utils/auth');
const loc = require('../../utils/location');

const app = getApp();

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    city: { name: '北京' },
    located: false,
    locating: false,
    loading: true,
    hotCities: [],
    recommend: [],
    recommendTitle: '热门推荐',
    recommendSub: '全国驴友都在去',
    hotSpots: [],
    shares: [],
    hasCityCache: false,
  },

  onLoad() {
    const sys = (app && app.globalData.systemInfo) || {};
    this.setData({
      statusBarHeight: sys.statusBarHeight || 20,
      navBarHeight: sys.navBarHeight || 44,
    });
    auth.ensureLogin().catch(() => {});
    this.init();
  },

  onShow() {
    // 从城市选择页返回后刷新推荐
    const city = loc.getCurrentCity();
    console.log(city, 'city')
    // if (city && this.data.city && city.id !== this.data.city.id) {
    //   this.setData({ city });
    //   this.loadRecommend(city);
    // }
  },

  async init() {
    const city = await this.resolveCity();
    this.setData({ city, loading: true });

    this.loadBaseData();
    await this.loadRecommend(city);
  },

  /** 无缓存城市时，用后端的热门城市兜底，避免写死 id */
  async resolveCity() {
    const cached = wx.getStorageSync('lvji_city');
    if (cached && cached.id) return cached;
    try {
      const res = await api.get('/cities/nearest', {}, { toast: false });
      if (res && res.city) {
        return res.city;
      }
    } catch (e) {
      // 忽略，使用占位城市
    }
    return loc.getCurrentCity();
  },

  /** 热门城市 / 热门景点 / 驴友分享，互不阻塞 */
  async loadBaseData() {
    try {
      const [hotCities, hotSpots, shareRes] = await Promise.all([
        api.get('/cities/hot', {}, { toast: false }),
        api.get('/spots/hot', { limit: 6 }, { toast: false }),
        api.get('/shares', { sort: 'hot', page: 1, pageSize: 3 }, { toast: false }),
      ]);
      this.setData({
        hotCities: hotCities || [],
        hotSpots: hotSpots || [],
        shares: (shareRes && shareRes.list) || [],
      });
    } catch (e) {
      // 首页弱化错误，保证其余区块可用
    }
  },

  /** 优先按定位推荐，失败回落到城市推荐 */
  async loadRecommend(city) {
    const limit = 10;
    try {
      const position = await loc.getLocation({ ignoreAuth: true });
      app.globalData.location = position;

      // 首次进入时用定位所在城市作为当前城市
      let currentCity = city;
      try {
        const nearest = await loc.resolveCityByLocation(position);
        if (nearest && nearest.city) {
          currentCity = nearest.city;
          if (!wx.getStorageSync('lvji_city')) loc.setCurrentCity(currentCity);
        }
      } catch (e) {
        // 城市解析失败不影响景点推荐
      }

      const res = await api.get(
        '/spots/recommend',
        { lat: position.latitude, lng: position.longitude, limit },
        { toast: false },
      );
      this.setData({
        city: currentCity,
        located: true,
        recommend: res.list || [],
        recommendTitle: '附近好去处',
        recommendSub: '按距离和热度为你挑选',
        loading: false,
      });
    } catch (e) {
      this.setData({ located: false });
      if (!wx.getStorageSync('lvji_city') && city.id) loc.setCurrentCity(city);
      await this.loadByCity(city);
    }
  },

  async loadByCity(city) {
    try {
      const res = await api.get(
        '/spots/recommend',
        { cityId: city.id, limit: 10 },
        { toast: false },
      );
      this.setData({
        recommend: (res && res.list) || [],
        recommendTitle: `${city.name}必去`,
        recommendSub: '本地热度排行',
        loading: false,
      });
    } catch (e) {
      this.setData({ recommend: [], loading: false });
    }
  },

  /** 手动开启定位 */
  async onEnableLocation() {
    if (this.data.locating) return;
    this.setData({ locating: true });
    const granted = await loc.openLocationSetting();
    if (granted) {
      wx.removeStorageSync('lvji_city');
      await this.loadRecommend(this.data.city);
    }
    this.setData({ locating: false });
  },

  onChooseCity() {
    wx.navigateTo({ url: '/pages/city/city' });
  },

  onSearch() {
    wx.navigateTo({ url: '/pages/explore/explore?focus=1' });
  },

  onCityTap(e) {
    const city = e.currentTarget.dataset.city;
    loc.setCurrentCity(city);
    this.setData({ city });
    this.loadByCity(city);
  },

  onMoreRecommend() {
    wx.navigateTo({ url: `/pages/explore/explore?cityId=${this.data.city.id}&cityName=${this.data.city.name}` });
  },

  onMoreHot() {
    wx.navigateTo({ url: '/pages/explore/explore?sort=heat' });
  },

  onMoreShares() {
    wx.navigateTo({ url: '/pages/share/list/list' });
  },

  onShareTap(e) {
    const share = e.detail || {};
    if (share.shareId) wx.navigateTo({ url: `/pages/spot/detail?id=${share.shareId}` });
  },

  async onPullDownRefresh() {
    await this.init();
    wx.stopPullDownRefresh();
  },

  onShareAppMessage() {
    return {
      title: '旅迹 · 发现身边值得去的地方',
      path: '/pages/index/index',
    };
  },
});
