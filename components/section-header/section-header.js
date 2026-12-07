Component({
  properties: {
    title: { type: String, value: '' },
    subtitle: { type: String, value: '' },
    moreText: { type: String, value: '全部' },
    showMore: { type: Boolean, value: false },
  },
  methods: {
    onMore() {
      this.triggerEvent('more');
    },
  },
});
