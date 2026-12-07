// 环境配置：通过小程序版本号区分开发/生产，避免手改地址
const envVersion = (() => {
  try {
    const info = wx.getAccountInfoSync();
    return info.miniProgram.envVersion || 'develop';
  } catch (e) {
    return 'develop';
  }
})();

// ====== 联调地址，改这一行即可 ======
// 1) 手机连电脑热点（当前方案）：'http://192.168.137.1:3000'
// 2) 模拟器/电脑本机：'http://localhost:3000'
// 3) 内网穿透：'https://xxxx.cpolar.top' 填穿透分配的 HTTPS 域名
const DEV_HOST = 'http://192.168.137.1:3000';

const ENV = {
  develop: {
    baseUrl: `${DEV_HOST}/api`,
    staticUrl: DEV_HOST,
    debug: true,
  },
  trial: {
    baseUrl: 'https://你的测试域名/api',
    staticUrl: 'https://你的测试域名',
    debug: true,
  },
  release: {
    baseUrl: 'https://你的正式域名/api',
    staticUrl: 'https://你的正式域名',
    debug: false,
  },
};

const current = ENV[envVersion] || ENV.develop;

module.exports = {
  envVersion,
  baseUrl: current.baseUrl,
  staticUrl: current.staticUrl,
  debug: current.debug,
  /** 未选择城市时的占位（id 为 0 表示"未确定"，首页会用热门城市兜底） */
  defaultCity: { id: 0, name: '全国', province: '' },
  /** 每页条数 */
  pageSize: 10,
};
