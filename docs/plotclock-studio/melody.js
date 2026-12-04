// 音符频率单位 Hz，时值单位毫秒；这些简短旋律为项目原创示例。
// 浏览器试听通过电脑发声，不控制 ESP32，也不代表已接好蜂鸣器。
(() => {
 // songs 保存“音高 Hz + 时长 ms”的数组；播放时把毫秒换成秒，排入电脑 Web Audio 的时间轴。
 // reset() 停止先前排程并恢复按钮状态；这里的声音由浏览器扬声器产生，和 ESP32/实体蜂鸣器无关。
 // async/await 让等待音频权限的步骤按顺序执行；await 后面通常是一个 Promise（稍后完成的操作）。

 'use strict';
 const songs={
  hello:{name:'你好，小贱钟',notes:[[523,180],[659,180],[784,260],[659,180],[784,400]]},
  mischief:{name:'调皮一下',notes:[[784,110],[659,110],[880,110],[784,110],[1047,220],[0,90],[784,240]]},
  finish:{name:'完成啦',notes:[[523,130],[659,130],[784,130],[1047,360]]},
  night:{name:'晚安，慢慢来',notes:[[659,350],[587,350],[523,450],[440,350],[523,600]]}
 };
 const select=document.getElementById('melodySelect'),play=document.getElementById('melodyPlay');
 const stop=document.getElementById('melodyStop'),status=document.getElementById('melodyStatus');
 let ctx=null, scheduled=[], endTimer=null;
 function reset(){
  if(endTimer){clearTimeout(endTimer);endTimer=null;}
  for(const o of scheduled){try{o.stop();}catch(_){}}
  scheduled=[];play.disabled=false;stop.disabled=true;
 }
 stop.addEventListener('click',()=>{reset();status.textContent='已停止试听。声音来自电脑，不是实体蜂鸣器。';});
 play.addEventListener('click',async()=>{
  reset();
  try{
   const AudioContext=window.AudioContext||window.webkitAudioContext;
   if(!AudioContext)throw Error('当前浏览器不支持音频播放');
   ctx=ctx||new AudioContext();await ctx.resume();
   const song=songs[select.value];let when=ctx.currentTime+0.04;
   for(const [freq,ms] of song.notes){
    const duration=ms/1000;
    if(freq){const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='square';osc.frequency.setValueAtTime(freq,when);
     gain.gain.setValueAtTime(0.0001,when);gain.gain.exponentialRampToValueAtTime(.035,when+.015);
     gain.gain.setValueAtTime(.035,when+Math.max(.016,duration-.03));gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
     osc.connect(gain);gain.connect(ctx.destination);osc.start(when);osc.stop(when+duration);scheduled.push(osc);}
    when+=duration+0.035;
   }
   play.disabled=true;stop.disabled=false;status.textContent='正在电脑试听：'+song.name+'。';
   endTimer=setTimeout(()=>{reset();status.textContent='试听完成。实体蜂鸣器仍待接线。';},Math.ceil((when-ctx.currentTime)*1000)+50);
  }catch(error){reset();status.textContent='无法播放：'+error.message;}
 });
})();
