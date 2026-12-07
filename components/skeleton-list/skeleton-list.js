Component({
  properties: {
    count: { type: Number, value: 3 },
    /** row / grid */
    mode: { type: String, value: 'row' },
  },
  data: {
    list: [],
  },
  observers: {
    count(count) {
      this.setData({ list: new Array(Math.max(1, count)).fill(0) });
    },
  },
  lifetimes: {
    attached() {
      this.setData({ list: new Array(Math.max(1, this.data.count)).fill(0) });
    },
  },
});
