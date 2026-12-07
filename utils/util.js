/** 毫秒级时间戳/ISO 字符串 -> 友好时间 */
function timeAgo(input) {
  if (!input) return '';
  const time = typeof input === 'number' ? input : new Date(input.replace(/-/g, '/')).getTime();
  const diff = Date.now() - time;
  if (diff < 0) return '刚刚';
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < 5 * minute) return '刚刚';
  if (diff < hour) return `${Math.floor(diff / minute)}分钟前`;
  if (diff < day) return `${Math.floor(diff / hour)}小时前`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}天前`;
  const d = new Date(time);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

/** 数字缩写：1200 -> 1.2k，12000 -> 1.2w */
function formatCount(num) {
  const n = Number(num) || 0;
  if (n < 1000) return `${n}`;
  if (n < 10000) return `${(n / 1000).toFixed(1).replace('.0', '')}k`;
  return `${(n / 10000).toFixed(1).replace('.0', '')}w`;
}

/** 距离展示（后端一般已返回 distanceText，这里做兜底） */
function formatDistance(km) {
  if (km === undefined || km === null || Number.isNaN(Number(km))) return '';
  const value = Number(km);
  if (value < 1) return `${Math.round(value * 1000)}m`;
  if (value < 100) return `${value.toFixed(1)}km`;
  return `${Math.round(value)}km`;
}

function debounce(fn, wait = 300) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

function throttle(fn, wait = 500) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= wait) {
      last = now;
      fn.apply(this, args);
    }
  };
}

/** 金额/价格兜底展示 */
function formatPrice(ticket) {
  if (!ticket) return '价格以景区为准';
  return ticket;
}

module.exports = {
  timeAgo,
  formatCount,
  formatDistance,
  formatPrice,
  debounce,
  throttle,
};
