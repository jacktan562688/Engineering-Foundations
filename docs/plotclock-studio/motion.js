// 动作进度来自设备的 PROGRESS 消息，是指令执行进度，不是传感器位置。
(() => {
 // 进度模块只负责展示：监听 job-progress/job-placement 事件，再把 detail 数据映射到标题、说明和进度条。
 // target 保存当前正在显示设备笔画进度的 SVG；paint(done) 用已完成笔画数更新样式，done 来自设备消息。
 // 事件由 app.js 从串口回传内容生成，页面显示的是执行指令进度，不是关节位置传感器读数。

 const panel=document.getElementById('progressPanel'), title=document.getElementById('progressTitle');
 const detail=document.getElementById('progressDetail'), bar=document.getElementById('progressBar');
 const placement=document.createElement('small');placement.hidden=true;placement.setAttribute('role','status');
 detail.after(placement);
 let target=null;
 document.getElementById('writeChar').addEventListener('click',()=>{target=document.getElementById('strokePreview');});
 document.getElementById('ideaWrite').addEventListener('click',()=>{target=document.getElementById('ideaSvg');});
 document.getElementById('drawWrite').addEventListener('click',()=>{target=document.getElementById('drawSvg');});
 document.getElementById('eraseButton').addEventListener('click',()=>{target=null;});
 function paint(done){if(!target)return;[...target.querySelectorAll('polyline')].forEach((line,i)=>{line.classList.toggle('stroke-complete',i<done);line.classList.toggle('stroke-pending',i>=done);});}
 window.addEventListener('job-placement',event=>{
  const {scale,dx,dy}=event.detail;
  const mm=n=>Math.abs(n)<0.05?'0.0':(n>0?'+':'')+n.toFixed(1);
  placement.textContent=`自动布局：缩放 ${(scale*100).toFixed(0)}%，相对中心平移 X ${mm(dx)}、Y ${mm(dy)} mm。预览为原设计，非实测位置。`;
  placement.hidden=false;
 });
 window.addEventListener('job-progress',event=>{
  const p=event.detail;panel.hidden=false;panel.classList.toggle('running',p.state==='busy'||p.state==='running'||p.state==='waiting');
  const name=p.kind==='ERASE'?'擦除':'书写';
  if(p.state==='waiting'){placement.hidden=true;placement.textContent='';}
  if(p.state==='waiting'||p.state==='busy'){title.textContent='正在准备'+name;detail.textContent='整条路径预检通过，准备执行 · 无位置反馈';bar.style.width='0%';if(p.kind==='WRITE')paint(0);}
  if(p.state==='running'){title.textContent='正在'+name;detail.textContent=p.kind==='WRITE'?`已发送第 ${p.done} / ${p.total} 笔 · 非实测位置`:`已执行 ${p.done} / ${p.total} 步 · 非实测位置`;bar.style.width=(p.total?Math.min(100,p.done/p.total*100):0)+'%';if(p.kind==='WRITE')paint(p.done);}
  if(p.state==='returning'){panel.classList.add('running');title.textContent='正在返回起点';detail.textContent='已抬笔，正在发送回程指令 · 非实测位置';}
  if(p.state==='done'){title.textContent=name+'指令已完成';detail.textContent='请检查实际书写效果与工具状态';bar.style.width='100%';}
  if(p.state==='error'){title.textContent='任务未完成';detail.textContent=p.message||'请检查标定与连接';}
 });
 document.getElementById('progressClose').addEventListener('click',()=>{panel.hidden=true;});
})();

