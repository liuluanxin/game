Component({
  properties: {
    digits: {
      type: Number,
      value: 4,
    },
    value: {
      type: String,
      value: '',
    },
    disabled: {
      type: Boolean,
      value: false,
    },
  },
  data: {
    slots: [] as Array<{ value: string; filled: boolean; index: number }>,
  },
  observers: {
    'digits, value': function (digits: number, value: string) {
      this.refreshSlots(digits, value || '');
    },
  },
  lifetimes: {
    attached() {
      this.refreshSlots(this.properties.digits, this.properties.value || '');
    },
  },
  methods: {
    refreshSlots(digits: number, value: string) {
      const slots = [];
      for (let i = 0; i < digits; i++) {
        const ch = value[i] || '';
        slots.push({ value: ch, filled: !!ch, index: i });
      }
      this.setData({ slots });
    },
    onDigit(e: WechatMiniprogram.TouchEvent) {
      if (this.properties.disabled) return;
      const digit = e.currentTarget.dataset.digit as string;
      const current = this.properties.value || '';
      if (current.length >= this.properties.digits) return;
      const next = current + digit;
      this.triggerEvent('change', { value: next });
      if (next.length === this.properties.digits) {
        this.triggerEvent('complete', { value: next });
      }
    },
    onDelete() {
      if (this.properties.disabled) return;
      const current = this.properties.value || '';
      if (!current) return;
      this.triggerEvent('change', { value: current.slice(0, -1) });
    },
    onClear() {
      if (this.properties.disabled) return;
      this.triggerEvent('change', { value: '' });
    },
  },
});
