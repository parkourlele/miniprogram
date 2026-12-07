const api = require('./request');

/**
 * 静默登录：已有 token 直接返回；没有则走 wx.login -> 后端换 token
 */
function ensureLogin() {
  const token = api.getToken();
  if (token) {
    return Promise.resolve({ token, user: api.getUser() });
  }
  return login();
}

/** 主动登录（会触发 wx.login） */
async function login() {
  const { code } = await new Promise((resolve, reject) =>
    wx.login({ success: resolve, fail: reject }),
  );
  const data = await api.post('/auth/login', { code }, { loading: false, toast: false });
  api.setToken(data.token);
  api.setUser(data.user);

  const app = getApp();
  if (app) {
    app.globalData.token = data.token;
    app.globalData.userInfo = data.user;
  }
  return data;
}

/** 获取当前用户信息（带一次服务端刷新） */
async function fetchProfile() {
  await ensureLogin();
  const user = await api.get('/users/me', {}, { toast: false });
  api.setUser(user);
  const app = getApp();
  if (app) app.globalData.userInfo = user;
  return user;
}

/** 更新昵称 / 头像 */
async function updateProfile(payload) {
  const user = await api.patch('/users/me', payload);
  api.setUser(Object.assign({}, api.getUser(), user));
  const app = getApp();
  if (app) app.globalData.userInfo = app.globalData.userInfo || {};
  return user;
}

function logout() {
  api.clearSession();
  const app = getApp();
  if (app) {
    app.globalData.token = '';
    app.globalData.userInfo = null;
  }
}

module.exports = { ensureLogin, login, fetchProfile, updateProfile, logout };
