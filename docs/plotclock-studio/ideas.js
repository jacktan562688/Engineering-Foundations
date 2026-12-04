// 英文和小图案预览：设备接收和汉字一致的 0~1 归一化笔画。
(() => {
  // 英文/图案生成器从 StudioPaths 得到 strokes 点列，render 把它们绘制到 SVG，确认后再发给设备。
  // current 保存最近一次预览结果；clear() 同时清空数据、界面和确认框，防止旧预览意外提交。
  // companion-create 是桌面伙伴发来的事件，detail 中的 type/value 决定生成英文、图案或汉字内容。

  'use strict';
  const $=id=>document.getElementById(id);
  const input=$('englishInput'), svg=$('ideaSvg'), empty=$('ideaEmpty');
  const confirmation=$('ideaConfirm'), write=$('ideaWrite');
  let current=null;
  function update(){
    const state=window.deviceControl.state();
    write.disabled=!(current && state.connected && state.web2 && state.calibrated && !state.busy && confirmation.checked);
    $('ideaStatus').textContent=state.busy?'任务运行中，请勿移动机构。':!state.connected?'连接 ESP32 并完成标定后可执行。':!state.web2?'请上传新版设备程序。':!state.calibrated?'机械尚未标定，只能预览。':!confirmation.checked?'请先核对实际起点和工具状态。':'轨迹将在设备端先进行完整预检。';
  }
  function clear(){window.StrokeAnimation.cancel(svg);$('replayIdea').disabled=true;current=null;svg.querySelectorAll('polyline').forEach(x=>x.remove());empty.hidden=false;$('ideaTitle').textContent='等待灵感';$('ideaCount').textContent='笔画预览';confirmation.checked=false;update();}
  function render(data){
    if(data.strokes.length>40)throw Error('笔画太多，请使用更短的内容。');
    current=data;
    svg.querySelectorAll('polyline').forEach(x=>x.remove());
    for(const stroke of data.strokes){
      const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');
      line.setAttribute('points',stroke.map(([x,y])=>`${x*1024},${(1-y)*1024}`).join(' '));
      svg.appendChild(line);
    }
    empty.hidden=true;$('replayIdea').disabled=false;window.StrokeAnimation.play(svg);$('ideaTitle').textContent=data.label;$('ideaCount').textContent=data.strokes.length+' 笔';$('ideaMessage').textContent=data.warning;
    confirmation.checked=false;update();
  }
  function english(){try{render(window.StudioPaths.english(input.value));}catch(error){clear();$('ideaMessage').textContent=error.message;}}
  function tab(englishMode){$('englishPanel').hidden=!englishMode;$('patternPanel').hidden=englishMode;$('tabEnglish').classList.toggle('active',englishMode);$('tabPattern').classList.toggle('active',!englishMode);$('tabEnglish').setAttribute('aria-pressed',String(englishMode));$('tabPattern').setAttribute('aria-pressed',String(!englishMode));clear();$('ideaMessage').textContent='内容会缩放进一个书写框；真实大小将在机械装好后标定。';}
  $('replayIdea').addEventListener('click',()=>window.StrokeAnimation.play(svg));
  $('tabEnglish').addEventListener('click',()=>tab(true));$('tabPattern').addEventListener('click',()=>tab(false));
  $('makeEnglish').addEventListener('click',english);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();english();}});
  input.addEventListener('input',()=>clear());
  document.querySelectorAll('[data-word]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.word;english();}));
  document.querySelectorAll('[data-pattern]').forEach(b=>b.addEventListener('click',()=>{try{render(window.StudioPaths.pattern(b.dataset.pattern));}catch(e){$('ideaMessage').textContent=e.message;}}));
  $('luckyWord').addEventListener('click',()=>{const words=['SMILE','DREAM','HELLO','LOVE','BRAVE','LUCKY','SHINE'];input.value=words[Math.floor(Math.random()*words.length)];english();});
  window.addEventListener('companion-create',event=>{
    const item=event.detail;
    try {
      if(item.type==='word'){tab(true);input.value=item.value;english();}
      else {tab(false);render(window.StudioPaths.pattern(item.value));}
      document.getElementById('ideas').scrollIntoView({behavior:'smooth',block:'start'});
    } catch(error){$('ideaMessage').textContent='无法创建预览：'+error.message;}
  });
  $('surprise').addEventListener('click',()=>{const names=Object.keys(window.StudioPaths.designs);render(window.StudioPaths.pattern(names[Math.floor(Math.random()*names.length)]));});
  confirmation.addEventListener('change',update);window.addEventListener('device-state',update);
  window.addEventListener('motion-intent',()=>{confirmation.checked=false;update();});
  write.addEventListener('click',async()=>{
    if(!current||!confirmation.checked)return;
    // 缩短浮点文本，避免圆形图案造成过长串口消息。
    const strokes=current.strokes.map(s=>s.map(p=>p.map(v=>Number(v.toFixed(4)))));
    try{await window.deviceControl.run('WRITE '+JSON.stringify(strokes));confirmation.checked=false;update();}
    catch(error){$('ideaMessage').textContent='无法执行：'+error.message;}
  });
  update();
})();
