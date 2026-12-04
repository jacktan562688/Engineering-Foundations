// 电脑时间同步及按需书写：只使用设备确认的状态，不自动启动机械。
(() => {
 // 本模块协调页面确认框、电脑时间同步状态和设备任务状态；refresh 每次都从共享控制器读取最新状态后决定按钮能否点击。
 // synced 是网页内存中的状态，不是自动检测出来的时间；校时成功事件才会把它设为 true。
 // addEventListener(事件名, 回调函数) 表示等用户操作或其他模块发出事件时再执行回调。

 const $=id=>document.getElementById(id);let synced=false,timer=null;
 const btn=$('writeClock'), sync=$('syncClock'), confirm=$('clockConfirm');
 function refresh(){
  const state=window.deviceControl.state();
  sync.disabled=!state.connected||!state.web2||state.busy;
  btn.disabled=!state.connected||!state.web2||!state.calibrated||state.busy||!synced||!confirm.checked;
  $('clockBadge').textContent=!state.connected?'● 等待设备连接':!state.web2?'● 需要新版设备程序':!state.calibrated?'● 等待机械标定':!synced?'● 等待校时':'● 准备就绪';
 }
 window.addEventListener('device-state',event=>{if(!event.detail.connected)synced=false;refresh();});
 window.addEventListener('motion-intent',()=>{confirm.checked=false;refresh();});
 confirm.addEventListener('change',refresh);
 window.addEventListener('rtc-result',event=>{clearTimeout(timer);synced=event.detail.ok;$('clockStatus').textContent=event.detail.ok?'设备已校时：'+event.detail.message.slice(7):'校时失败：'+event.detail.message;refresh();});
 sync.addEventListener('click',async()=>{
  synced=false;refresh();$('clockStatus').textContent='正在向设备发送电脑时间…';
  clearTimeout(timer);timer=setTimeout(()=>{$('clockStatus').textContent='设备未确认校时；请确认已上传新版 web_device.py。';},4000);
  try{await window.deviceControl.syncClock();}
  catch(e){clearTimeout(timer);$('clockStatus').textContent='校时失败：'+e.message;}
 });
 btn.addEventListener('click',async()=>{
  if(btn.disabled)return;
  try{await window.deviceControl.run('CLOCK');confirm.checked=false;refresh();$('clockStatus').textContent='已发送写时间任务，设备将先做路径预检。';}
  catch(e){$('clockStatus').textContent='未能开始：'+e.message;}
 });
 refresh();
})();
