const api = require('../../utils/request');
const auth = require('../../utils/auth');
const { timeAgo, formatCount } = require('../../utils/util');

Component({
  properties: {
    share: { type: Object, value: {} },
    /** 是否显示所属景点 */
    showSpot: { type: Boolean, value: false },
  },
  data: {
    timeText: '',
    likeText: '0',
    liked: false,
    likeCount: 0,
    avatarInitial: '旅',
    liking: false,
  },
  observers: {
    share(share) {
      if (!share) return;
      this.setData({
        timeText: timeAgo(share.createdAt),
        liked: !!share.liked,
        likeCount: share.likeCount || 0,
        likeText: formatCount(share.likeCount || 0),
        avatarInitial: ((share.user && share.user.nickname) || '旅').slice(0, 1),
      });
    },
  },
  methods: {
    async onLike() {
      if (this.data.liking) return;
      try {
        this.setData({ liking: true });
        await auth.ensureLogin();
        const res = await api.post(`/shares/${this.data.share.id}/like`, {}, { loading: false });
        this.setData({
          liked: res.liked,
          likeCount: res.likeCount,
          likeText: formatCount(res.likeCount),
        });
        this.triggerEvent('likechange', res);
      } catch (e) {
        // 请求层已提示
      } finally {
        this.setData({ liking: false });
      }
    },

    onPreview(e) {
      const url = e.currentTarget.dataset.url;
      const images = this.data.share.images || [];
      wx.previewImage({ current: url, urls: images });
    },

    onSpotTap() {
      const spot = this.data.share.spot;
      if (!spot || !spot.id) return;
      wx.navigateTo({ url: `/pages/spot/detail?id=${spot.id}` });
    },
  },
});
