Component({
  properties: {
    title: { type: String, value: '这里还空着' },
    desc: { type: String, value: '换个条件试试吧' },
    actionText: { type: String, value: '' },
  },
  methods: {
    onAction() {
      this.triggerEvent('action');
    },
  },
});
