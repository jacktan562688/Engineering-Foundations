// 角色选择仅控制 OLED，不发送舵机指令。
(() => {
  // 这个模块在已有页面节点中创建角色下拉框和按钮，DOM 方法负责“造节点、填内容、放进页面”。
  // 点击时把选择值交给 deviceControl.character；设备回传 character-result 后再更新按钮和提示。

  const host=document.querySelector('.screen-simulator');
  if(!host)return;
  const wrap=document.createElement('div');
  wrap.className='screen-character-select';
  const label=document.createElement('label'); label.textContent='屏幕角色 ';
  const select=document.createElement('select'); select.setAttribute('aria-label','屏幕角色');
  [['cat','原创小猫'],['frieren','芙莉莲'],['gojo','五条悟'],['mikoto','御坂美琴'],['asuka','明日香'],['rei','绫波丽']].forEach(([value,text])=>{const o=document.createElement('option');o.value=value;o.textContent=text;select.append(o)});
  const button=document.createElement('button');button.textContent='显示角色';
  const status=document.createElement('small');status.setAttribute('role','status');status.textContent='选择角色后显示到实体屏幕。';
  label.append(select);wrap.append(label,button,status);host.append(wrap);
  button.addEventListener('click',async()=>{try{button.disabled=true;await window.deviceControl.character(select.value);status.textContent='已发送，等待设备确认…';}catch(e){status.textContent=e.message;button.disabled=false;}});
  window.addEventListener('character-result',e=>{button.disabled=false;status.textContent=e.detail.startsWith('CHAR_OK ')?'设备已更新，请观察屏幕。':'切换失败，请检查设备和屏幕连接。';});
  window.addEventListener('device-state',e=>{if(!e.detail.connected)button.disabled=false;});
})();
