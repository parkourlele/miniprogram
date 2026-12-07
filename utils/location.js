const config = require('../config/index');
const api = require('./request');

/**
 * 获取定位：处理"未授权/拒绝过"的情况，返回 { latitude, longitude }
 * 用户拒绝时 reject，调用方自行兜底
 */
function getLocation(options = {}) {
  return new Promise((resolve, reject) => {
    wx.getSetting({
      success: (setting) => {
        const auth = setting.authSetting['scope.userLocation'];
        if (auth === false && !options.ignoreAuth) {
          reject({ type: 'denied' });
          return;
        }
        wx.getLocation({
          type: 'gcj02',
          success: (res) =>
            resolve({ latitude: res.latitude, longitude: res.longitude }),
          fail: (err) => reject({ type: 'fail', err }),
        });
      },
      fail: (err) => reject({ type: 'fail', err }),
    });
  });
}

/** 弹窗引导用户去设置页开启定位 */
function openLocationSetting() {
  return new Promise((resolve) => {
    wx.showModal({
      title: '需要定位权限',
      content: '开启定位后，可以为你推荐附近的景点',
      confirmText: '去开启',
      success: (res) => {
        if (!res.confirm) return resolve(false);
        wx.openSetting({
          success: (setting) => resolve(!!setting.authSetting['scope.userLocation']),
          fail: () => resolve(false),
        });
      },
      fail: () => resolve(false),
    });
  });
}

/** 根据定位解析最近城市 */
function resolveCityByLocation(location) {
  return api.get(
    '/cities/nearest',
    { lat: location.latitude, lng: location.longitude },
    { toast: false },
  );
}

/** 记录用户选择的城市 */
function setCurrentCity(city) {
  const app = getApp();
  if (app) app.globalData.city = city;
  wx.setStorageSync('lvji_city', city);
}

function getCurrentCity() {
  const app = getApp();
  if (app && app.globalData.city) return app.globalData.city;
  const cached = wx.getStorageSync('lvji_city');
  return cached && cached.id ? cached : Object.assign({}, config.defaultCity);
}

module.exports = {
  getLocation,
  openLocationSetting,
  resolveCityByLocation,
  setCurrentCity,
  getCurrentCity,
};
