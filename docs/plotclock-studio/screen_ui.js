// 检测到 I2C 响应不代表屏幕内容已经被肉眼验证。
(() => {
  // update() 读取共享的设备状态对象，再把连接情况和 screen 能力写到提示文字。
  // device-state 是 app.js 发出的自定义事件；先注册监听，再主动调用一次 update()，因此初次打开也会显示状态。

  const label=document.getElementById('screenDeviceStatus');
  function update() {
    const s=window.deviceControl.state();
    label.textContent=!s.connected?'实体屏幕：设备未连接':s.screen?'实体屏幕：检测到 I²C 响应，显示效果待确认':'实体屏幕：未检测到或驱动初始化失败';
  }
  window.addEventListener('device-state',update);update();
})();
