// 根据新角度标定和参考模型计算的 A 点命令；不是实测位置。
(() => {
 // 这是“A 点三轴保持”界面的薄层：读取设备能力与当前状态，发出一组三轴脉宽，并等待 hold-result。
 // pending 表示等待回执，locked 防止设备超时后继续重复启用；具体串口工作由 app.js 的 deviceControl 完成。

 const $=id=>document.getElementById(id);let pending=false,locked=false,timer=null;
 function refresh(){const s=window.deviceControl.state();$('holdStart').disabled=!s.connected||!s.web2||!s.hold||s.busy||pending||locked;
  if(!s.connected){pending=false;locked=false;clearTimeout(timer);$('holdStatus').textContent='连接支持此功能的设备程序后可使用。';}
  else if(!s.hold)$('holdStatus').textContent='请先上传新版 web_device.py 并重新连接。';}
 window.addEventListener('device-state',refresh);
 window.addEventListener('hold-result',e=>{clearTimeout(timer);pending=false;locked=true;$('holdStatus').textContent=e.detail.ok?'三路 PWM 已启用；这是指令，不是实测位置。':'初始化失败：'+e.detail.message+'；可能已有部分轴启用，先切断舵机电源检查。';refresh();});
 $('holdStart').addEventListener('click',async()=>{
  const values=[2379,1312,1340]; // Z 与设备 settings.py 中的普通抬笔值一致。
  pending=true;refresh();$('holdStatus').textContent='正在启用，首次输出可能造成运动…';
  timer=setTimeout(()=>{if(pending){pending=false;locked=true;$('holdStatus').textContent='设备未确认；可能部分舵机已启用，请切断舵机电源检查。';refresh();}},4000);
  try{await window.deviceControl.hold(values);}catch(e){clearTimeout(timer);pending=false;locked=true;$('holdStatus').textContent='发送失败：'+e.message+'。请检查连接。';refresh();}
 });refresh();
})();
