const api = require('../../../utils/request');
const auth = require('../../../utils/auth');
const { debounce } = require('../../../utils/util');

Page({
  data: {
    spotId: 0,
    spotName: '',
    content: '',
    images: [],
    maxLength: 500,
    submitting: false,
    sheetVisible: false,
    pickerKeyword: '',
    pickerList: [],
    pickerLoading: false,
  },

  onLoad(options) {
    this.setData({
      spotId: Number(options.spotId) || 0,
      spotName: options.spotName ? decodeURIComponent(options.spotName) : '',
    });
    this.searchSpots = debounce(this.doSearchSpots.bind(this), 300);
  },

  /* ---------------- 内容 ---------------- */
  onInput(e) {
    this.setData({ content: e.detail.value });
  },

  /* ---------------- 选景点 ---------------- */
  openSheet() {
    this.setData({ sheetVisible: true });
    if (!this.data.pickerList.length) this.fetchPickerSpots();
  },

  closeSheet() {
    this.setData({ sheetVisible: false });
  },

  noop() {},

  async fetchPickerSpots() {
    this.setData({ pickerLoading: true });
    try {
      const list = this.data.pickerKeyword
        ? await api.get('/spots', { keyword: this.data.pickerKeyword, pageSize: 10 }, { toast: false })
        : await api.get('/spots/hot', { limit: 10 }, { toast: false });
      const rows = Array.isArray(list) ? list : (list && list.list) || [];
      this.setData({ pickerList: rows, pickerLoading: false });
    } catch (e) {
      this.setData({ pickerLoading: false });
    }
  },

  onPickerInput(e) {
    this.setData({ pickerKeyword: e.detail.value });
    this.searchSpots();
  },

  onPickerSelect(e) {
    const spot = e.currentTarget.dataset.spot;
    this.setData({
      spotId: spot.id,
      spotName: spot.name,
      sheetVisible: false,
    });
  },

  /* ---------------- 图片 ---------------- */
  async onChooseImage() {
    const remain = 9 - this.data.images.length;
    if (remain <= 0) {
      wx.showToast({ title: '最多 9 张图片', icon: 'none' });
      return;
    }
    try {
      const res = await new Promise((resolve, reject) =>
        wx.chooseMedia({
          count: remain,
          mediaType: ['image'],
          sizeType: ['compressed'],
          sourceType: ['album', 'camera'],
          success: resolve,
          fail: reject,
        }),
      );
      await this.uploadFiles((res.tempFiles || []).map((f) => f.tempFilePath));
    } catch (e) {
      // 用户取消
    }
  },

  async uploadFiles(paths) {
    if (!paths.length) return;
    wx.showLoading({ title: '上传中', mask: true });
    try {
      await auth.ensureLogin();
      const urls = [];
      for (const path of paths) {
        const url = await api.uploadImage(path);
        urls.push(url);
      }
      this.setData({ images: this.data.images.concat(urls).slice(0, 9) });
    } catch (e) {
      wx.showToast({ title: '图片上传失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  onPreviewImage(e) {
    const url = e.currentTarget.dataset.url;
    wx.previewImage({ current: url, urls: this.data.images });
  },

  onDeleteImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.images.slice();
    images.splice(index, 1);
    this.setData({ images });
  },

  /* ---------------- 发布 ---------------- */
  async onSubmit() {
    const { spotId, content, images, submitting } = this.data;
    if (submitting) return;
    if (!spotId) {
      wx.showToast({ title: '先选择一个景点', icon: 'none' });
      return;
    }
    if (!content || content.trim().length < 5) {
      wx.showToast({ title: '至少写 5 个字，分享才有参考价值', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    try {
      await auth.ensureLogin();
      const share = await api.post('/shares', {
        spotId,
        content: content.trim(),
        images,
      });
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => {
        wx.redirectTo({
          url: `/pages/spot/detail?id=${spotId}`,
          fail: () => wx.navigateBack(),
        });
      }, 900);
      return share;
    } catch (e) {
      this.setData({ submitting: false });
    }
  },
});
