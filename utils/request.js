const config = require('../config/index');

const TOKEN_KEY = 'lvji_token';
const USER_KEY = 'lvji_user';

let loadingCount = 0;

/* ---------------- 本地会话 ---------------- */
const getToken = () => wx.getStorageSync(TOKEN_KEY) || '';
const setToken = (token) => wx.setStorageSync(TOKEN_KEY, token);
const getUser = () => wx.getStorageSync(USER_KEY) || null;
const setUser = (user) => wx.setStorageSync(USER_KEY, user);
const clearSession = () => {
  wx.removeStorageSync(TOKEN_KEY);
  wx.removeStorageSync(USER_KEY);
};

/* ---------------- loading ---------------- */
function showLoading(text) {
  loadingCount += 1;
  if (loadingCount === 1) wx.showLoading({ title: text || '加载中', mask: true });
}
function hideLoading() {
  loadingCount = Math.max(0, loadingCount - 1);
  if (loadingCount === 0) wx.hideLoading();
}

/* ---------------- 底层请求 ---------------- */
/** 去掉 GET 查询里的 undefined / null / 空字符串，避免后端校验报错 */
function cleanParams(data) {
  if (!data || typeof data !== 'object') return data;
  const out = {};
  Object.keys(data).forEach((key) => {
    const value = data[key];
    if (value === undefined || value === null || value === '') return;
    out[key] = value;
  });
  return out;
}

function rawRequest(options) {
  const method = options.method || 'GET';
  const data = method === 'GET' ? cleanParams(options.data) : options.data || {};
  return new Promise((resolve, reject) => {
    wx.request({
      url: config.baseUrl + options.url,
      method,
      data,
      timeout: options.timeout || 10000,
      header: Object.assign(
        { 'Content-Type': 'application/json' },
        options.header || {},
      ),
      success: (res) => resolve(res),
      fail: (err) => reject(err),
    });
  });
}

/** 静默重新登录（token 过期时用），返回新 token */
async function relogin() {
  const { code } = await new Promise((resolve, reject) =>
    wx.login({ success: resolve, fail: reject }),
  );
  const res = await rawRequest({
    url: '/auth/login',
    method: 'POST',
    data: { code },
  });
  const body = res.data || {};
  if (body.code !== 0 || !body.data || !body.data.token) {
    throw new Error(body.message || '登录失败');
  }
  setToken(body.data.token);
  setUser(body.data.user);
  const app = getApp();
  if (app) {
    app.globalData.token = body.data.token;
    app.globalData.userInfo = body.data.user;
  }
  return body.data.token;
}

/**
 * 把 wx.request 的 errMsg 翻译成能看懂的原因，并打印完整 URL 方便排错
 * 常见 errMsg：request:fail timeout / net::ERR_CONNECTION_REFUSED / url not in domain list
 */
function normalizeError(err, url) {
  const errMsg = (err && (err.errMsg || err.message)) || '';
  console.error('[request fail]', config.baseUrl + (url || ''), errMsg || err);
  if (!errMsg) return '网络不太好，请稍后再试';
  if (errMsg.indexOf('domain list') > -1) {
    return '域名未校验通过，请在开发者工具关闭合法域名校验';
  }
  if (errMsg.indexOf('timeout') > -1) return '请求超时，请检查手机与电脑是否同一网络';
  if (errMsg.indexOf('ERR_CONNECTION_REFUSED') > -1 || errMsg.indexOf('fail -102') > -1) {
    return '连接被拒绝，后端未启动或端口不可达';
  }
  if (errMsg.indexOf('ERR_NAME_NOT_RESOLVED') > -1) return '域名解析失败，请检查 baseUrl';
  if (errMsg.indexOf('ERR_CONNECTION_TIMED_OUT') > -1) return '连接超时，可能是防火墙或网络隔离';
  return errMsg;
}

/**
 * 统一请求：自动带 token、统一错误提示、401 自动重登重试一次
 * 返回业务 data（已剥离 { code, message, data } 外壳）
 */
async function request(options) {
  const withLoading = options.loading !== false && options.method !== 'GET';
  if (options.loading || withLoading) showLoading(options.loadingText);

  try {
    const token = getToken();
    const res = await rawRequest(
      Object.assign({}, options, {
        header: Object.assign(
          token ? { Authorization: `Bearer ${token}` } : {},
          options.header || {},
        ),
      }),
    );

    const body = res.data || {};

    // token 失效：清掉重新登录后再试一次
    if (res.statusCode === 401 || body.code === 401) {
      clearSession();
      if (!options._retried) {
        await relogin();
        return request(Object.assign({}, options, { _retried: true }));
      }
      throw new Error('登录已失效，请重新进入小程序');
    }

    if (res.statusCode >= 400 || body.code !== 0) {
      throw new Error(body.message || `请求失败(${res.statusCode})`);
    }

    return body.data;
  } catch (err) {
    const message = normalizeError(err, options.url);
    if (options.toast !== false) {
      wx.showToast({ title: message, icon: 'none', duration: 2000 });
    }
    throw err;
  } finally {
    if (options.loading || withLoading) hideLoading();
  }
}

const get = (url, data, options) =>
  request(Object.assign({ url, method: 'GET', data }, options || {}));
const post = (url, data, options) =>
  request(Object.assign({ url, method: 'POST', data }, options || {}));
const patch = (url, data, options) =>
  request(Object.assign({ url, method: 'PATCH', data }, options || {}));
const del = (url, data, options) =>
  request(Object.assign({ url, method: 'DELETE', data }, options || {}));

/** 图片上传，返回服务端可访问的 url */
function uploadImage(filePath) {
  const base = config.baseUrl.replace(/\/api$/, '');
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${base}/api/uploads/images`,
      filePath,
      name: 'files',
      header: { Authorization: `Bearer ${getToken()}` },
      success: (res) => {
        try {
          const body = JSON.parse(res.data);
          if (body.code === 0 && body.data.urls && body.data.urls.length) {
            resolve(body.data.urls[0]);
          } else {
            reject(new Error(body.message || '上传失败'));
          }
        } catch (e) {
          reject(new Error('上传失败'));
        }
      },
      fail: reject,
    });
  });
}

module.exports = {
  request,
  get,
  post,
  patch,
  del,
  uploadImage,
  getToken,
  setToken,
  getUser,
  setUser,
  clearSession,
  relogin,
};
