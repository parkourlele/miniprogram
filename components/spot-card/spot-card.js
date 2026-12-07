const { formatCount } = require('../../utils/util');

Component({
  properties: {
    spot: { type: Object, value: {} },
    /** row：横向列表卡片；grid：两列瀑布卡片 */
    mode: { type: String, value: 'row' },
    /** 是否展示城市名 */
    showCity: { type: Boolean, value: false },
  },
  data: {
    heatText: '',
    cityName: '',
    initial: '旅',
    coverFailed: false,
  },
  observers: {
    spot(spot) {
      if (!spot) return;
      this.setData({
        heatText: formatCount(spot.heat),
        cityName: (spot.city && spot.city.name) || '',
        initial: (spot.name || '旅').slice(0, 1),
        coverFailed: false,
      });
    },
  },
  methods: {
    onTap() {
      const id = this.data.spot && this.data.spot.id;
      if (!id) return;
      wx.navigateTo({ url: `/pages/spot/detail?id=${id}` });
    },
    onCoverError() {
      this.setData({ coverFailed: true });
    },
  },
});
