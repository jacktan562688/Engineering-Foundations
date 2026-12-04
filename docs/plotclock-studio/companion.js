// 网页桌面伙伴：屏幕可显示英文心情，电脑预览仍单独显示中文。
(() => {
  // 桌面伙伴把用户点击转换成预览事件或屏幕心情命令；不会直接执行写字机械任务。
  // moods/antics 是“界面选项 → 类型和值”的数据表；create(type, value) 把这两个参数通过自定义事件传给灵感工作台。
  // 箭头函数 () => {...} 会保留外层 this（本文件未依赖它），也常用于 click/change 等事件回调。

  'use strict';
  const $=id=>document.getElementById(id);
  const face=$('companionFace'), screen=$('screenText'), response=$('companionResponse');
  const moods={
    happy:{face:'^ᴗ^', text:'把好心情画下来', detail:'今天的快乐，画一颗小太阳吧。',type:'pattern',value:'sun'},
    tired:{face:'• ᴗ •', text:'辛苦啦，慢慢来', detail:'休息一下，让一个笑脸陪陪你。',type:'pattern',value:'smile'},
    focus:{face:'-ᴗ-', text:'一起安静专注', detail:'给自己一点时间，也给自己一点勇气。',type:'word',value:'FOCUS'},
    excited:{face:'✧ᴗ✧', text:'灵感正在发芽', detail:'把这一刻的灵感变成一朵小花。',type:'pattern',value:'flower'}
  };
  let selected=null, endAt=null, timer=null, audio=null;
  function screenShow(expression,text){face.textContent=expression;screen.textContent=text;}
  function create(type,value){window.dispatchEvent(new CustomEvent('companion-create',{detail:{type,value}}));}
  function sound(){
    if(!$('previewSound').checked)return;
    try {
      const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
      audio=audio||new Context(); if(audio.state==='suspended')audio.resume();
      const oscillator=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime;
      oscillator.type='sine';oscillator.frequency.setValueAtTime(660,now);
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.06,now+.02);gain.gain.exponentialRampToValueAtTime(.0001,now+.25);
      oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(now);oscillator.stop(now+.27);
    } catch (_) { $('focusStatus').textContent='电脑音效不可用，计时仍可使用。'; }
  }
  const preview=document.createElement('button');preview.type='button';preview.className='mood-preview';preview.textContent='预览它的想法 ↗';preview.hidden=true;
  response.after(preview);
  preview.addEventListener('click',()=>{if(selected)create(selected.type,selected.value);});
  document.querySelectorAll('[data-mood]').forEach(button=>button.addEventListener('click',()=>{
    selected=moods[button.dataset.mood];document.querySelectorAll('[data-mood]').forEach(b=>b.classList.toggle('selected',b===button));
    screenShow(selected.face,selected.text);response.textContent=selected.detail;preview.hidden=false;sound();
    window.deviceControl.mood(button.dataset.mood).catch(()=>{});
  }));
  const playfulToggle=$('playfulToggle'), tease=$('teaseButton'), playfulMessage=$('playfulMessage');
  const antics=[
    {face:'>ᴗ<',screen:'嘿嘿，抓到你啦',text:'偷偷在你的创作区藏了一颗小星星。',type:'pattern',value:'star'},
    {face:'•̀ᴗ•́',screen:'不许偷懒哦',text:'今天想送你一颗小爱心。',type:'pattern',value:'heart'},
    {face:'^▽^',screen:'我有一个小秘密',text:'想看我准备的惊喜吗？',type:'pattern',value:'smile'},
    {face:'◕ᴗ◕',screen:'哼，我要画画',text:'我偷偷挑了一个词，想和你分享。',type:'word',value:'HELLO'}
  ];
  let lastAntic=-1, currentAntic=null;
  const anticPreview=document.createElement('button');anticPreview.type='button';anticPreview.className='mood-preview';anticPreview.textContent='看看它准备了什么 ↗';anticPreview.hidden=true;
  playfulMessage.after(anticPreview);
  playfulToggle.addEventListener('change',()=>{tease.disabled=!playfulToggle.checked;currentAntic=null;anticPreview.hidden=true;playfulMessage.textContent=playfulToggle.checked?'准备好啦，戳一戳试试。':'调皮模式已关闭；不会自动触发动作。';});
  tease.addEventListener('click',()=>{
    if(!playfulToggle.checked)return;
    let i=Math.floor(Math.random()*antics.length);if(i===lastAntic)i=(i+1)%antics.length;
    lastAntic=i;currentAntic=antics[i];screenShow(currentAntic.face,currentAntic.screen);playfulMessage.textContent=currentAntic.text;anticPreview.hidden=false;sound();
  });
  anticPreview.addEventListener('click',()=>{if(currentAntic&&playfulToggle.checked)create(currentAntic.type,currentAntic.value);});
  $('dailyCard').addEventListener('click',()=>{
    const words=['SMILE','BRAVE','SHINE','DREAM','LOVE','HELLO','LUCKY'];
    // 同一天多次打开保持相同结果；依据电脑本地日期，并非定时自动运行。
    const d=new Date(),key=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
    const word=words[key%words.length];screenShow('^ᴗ^','今日一签 · '+word);response.textContent='今天的小签是 '+word+'。已送到创作区预览。';sound();create('word',word);
  });
  $('surpriseCard').addEventListener('click',()=>{
    const names=Object.keys(window.StudioPaths.designs),name=names[Math.floor(Math.random()*names.length)];
    screenShow('✧ᴗ✧','惊喜准备好啦');response.textContent='已随机选择一张小图案，送到创作区预览。';sound();create('pattern',name);
  });
  $('portraitCard').addEventListener('click',()=>{screenShow('•ᴗ•','你好，我是小贱钟');response.textContent='用一张简笔笑脸代表桌面伙伴。';create('pattern','smile');});
  $('lessonCard').addEventListener('click',()=>document.getElementById('hanzi').scrollIntoView({behavior:'smooth',block:'start'}));
  $('messageMode').addEventListener('click',()=>{response.textContent='留言与自动擦除需要完成右上角工具取放机构和擦除路径标定，目前尚不能自动运行。';document.getElementById('erase').scrollIntoView({behavior:'smooth',block:'start'});});
  function setClock(seconds){const s=Math.max(0,Math.ceil(seconds));$('focusDisplay').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
  function tick(){
    if(endAt===null)return;
    const remaining=(endAt-Date.now())/1000;setClock(remaining);
    if(remaining<=0){clearInterval(timer);timer=null;endAt=null;$('focusStart').disabled=false;$('focusMinutes').disabled=false;$('focusStatus').textContent='专注完成，休息一下吧。';screenShow('^ᴗ^','专注完成，辛苦啦');sound();}
  }
  $('focusStart').addEventListener('click',()=>{
    const minutes=Number($('focusMinutes').value);
    if(!Number.isInteger(minutes)||minutes<1||minutes>120){$('focusStatus').textContent='请输入 1–120 分钟的整数。';return;}
    // 在用户点击时尝试解锁浏览器音频；计时结束后播放需浏览器允许。
    if($('previewSound').checked){try{const C=window.AudioContext||window.webkitAudioContext;if(C){audio=audio||new C();audio.resume();}}catch(_) {}}
    endAt=Date.now()+minutes*60000;$('focusStart').disabled=true;$('focusMinutes').disabled=true;$('focusStatus').textContent='正在专注，计时在此网页中进行。';screenShow('-ᴗ-','专注时间进行中');tick();timer=setInterval(tick,250);
  });
  $('focusReset').addEventListener('click',()=>{if(timer)clearInterval(timer);timer=null;endAt=null;$('focusStart').disabled=false;$('focusMinutes').disabled=false;const n=Number($('focusMinutes').value);setClock(Number.isInteger(n)&&n>=1&&n<=120?n*60:1500);$('focusStatus').textContent='已重置。计时在网页中进行；关闭页面后不会继续。';screenShow('•ᴗ•','你好，今天也加油');});
  $('focusMinutes').addEventListener('change',()=>{const n=Number($('focusMinutes').value);if(endAt===null&&Number.isInteger(n)&&n>=1&&n<=120)setClock(n*60);});
  window.addEventListener('job-progress',event=>{
    const p=event.detail;
    if(p.state==='waiting'||p.state==='busy')screenShow('◌ᴗ◌','正在准备 '+(p.kind==='ERASE'?'擦除':'书写'));
    else if(p.state==='running')screenShow('•ᴗ•',(p.kind==='ERASE'?'擦除进度 ':'书写进度 ')+p.done+'/'+p.total);
    else if(p.state==='done'){screenShow('^ᴗ^','完成啦，请检查效果');sound();}
    else if(p.state==='error')screenShow('•︵•','任务未完成，请检查');
  });
})();
