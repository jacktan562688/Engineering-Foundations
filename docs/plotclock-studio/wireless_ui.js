// 一次只启动一种传输方式；切换时串口程序停止并释放舵机保持力。
(() => {
 // 连接面板通过 DOM API 新建手机无线控制区域；目标节点不存在时提前 return，避免访问空节点。
 // 点击按钮后把 data-wireless 中的 ble/wifi 值传给共享控制器；async/await 等待请求结果并更新页面反馈。

 const target=document.querySelector('.connection');
 if(!target)return;
 const box=document.createElement('section');box.className='connection';
 box.innerHTML='<div class="connection-info"><div><strong>手机无线控制</strong><p>选择一种模式；切换会断开 USB 控制，屏幕显示连接密钥。</p><p id="wirelessStatus" role="status">蓝牙使用手机 BLE 客户端；Wi-Fi 使用手机浏览器。</p></div></div><div class="connection-actions"><button class="outline" data-wireless="ble">启动蓝牙</button><button class="outline" data-wireless="wifi">启动 Wi-Fi</button></div>';
 target.after(box);
 const help=document.createElement('details');
 help.innerHTML='<summary>手机连接步骤</summary><p>设备上电默认开启蓝牙，屏幕显示 BLE KEY 和 12 位密钥。手机在 BLE 客户端连接 PlotClock，订阅 Nordic UART TX 通知，向 RX 发送“密钥 空格 JSON 换行”。例如：<code>密钥 {"op":"status"}</code>。</p><p>手机端可发送 <code>密钥 {"op":"mode","value":"wifi"}</code> 切换热点；再连接 PlotClock 热点，密码为屏幕的新密钥，浏览器访问 192.168.4.1。</p><p>无线任务进行时无法通过手机页面中断，切换模式会释放舵机保持信号。</p>';
 box.querySelector('.connection-info > div').append(help);
 box.querySelectorAll('[data-wireless]').forEach(button=>button.addEventListener('click',async()=>{
  try{button.disabled=true;await window.deviceControl.wireless(button.dataset.wireless);document.getElementById('wirelessStatus').textContent=button.dataset.wireless==='ble'?'已请求蓝牙；请使用手机 BLE 客户端连接 PlotClock，输入屏幕显示的密钥。':'已请求 Wi-Fi；手机连接 PlotClock 热点，在浏览器访问 192.168.4.1。';}
  catch(error){document.getElementById('wirelessStatus').textContent=error.message;}
  finally{button.disabled=false;}
 }));
})();
