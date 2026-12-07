Component({
  properties: {
    /** loading：加载中；noMore：没有更多；hidden：不展示 */
    status: { type: String, value: 'hidden' },
    noMoreText: { type: String, value: '已经到底啦' },
    loadingText: { type: String, value: '正在加载…' },
  },
});
