// 软件演示：从第一笔到最后一笔，依次显示每段轨迹；与真实设备进度独立。
(() => {
  // 这是纯网页预览动画。WeakMap 用 SVG 节点作为键保存动画任务，节点不用时不会被这张表强行留在内存里。
  // play(svg) 的参数是目标 SVG；cancel(svg) 可取消该图的 requestAnimationFrame 循环并清理临时样式。
  // animate(now) 是浏览器逐帧调用的函数；now 是当前帧时间，按路径长度算出这一笔的绘制比例。

  const tasks=new WeakMap();
  function cancel(svg){
    const task=tasks.get(svg);
    if(task){task.cancelled=true;cancelAnimationFrame(task.frame);tasks.delete(svg);}
    svg.querySelectorAll('polyline').forEach(line=>{line.style.strokeDasharray='';line.style.strokeDashoffset='';line.style.opacity='';});
  }
  function play(svg){
    cancel(svg);
    const lines=[...svg.querySelectorAll('polyline')];
    if(!lines.length)return;
    // 在运行任务期间，预览颜色由设备进度控制，不覆盖真实进度状态。
    if(window.deviceControl && window.deviceControl.state().busy)return;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const task={cancelled:false,frame:0};tasks.set(svg,task);
    const lengths=lines.map(line=>Math.max(1,line.getTotalLength()));
    lines.forEach((line,i)=>{
      line.style.opacity='0';line.style.strokeDasharray=String(lengths[i]);line.style.strokeDashoffset=String(lengths[i]);
      line.classList.remove('stroke-complete','stroke-pending');
    });
    let index=0,started=null;
    // requestAnimationFrame 把 now（浏览器帧时间戳）传进来；每帧更新一小段虚线偏移，形成逐笔动画。
    function animate(now){
      if(task.cancelled)return;
      if(index>=lines.length){tasks.delete(svg);return;}
      const line=lines[index],length=lengths[index];
      if(started===null){started=now;line.style.opacity='1';}
      // 长笔画稍慢，避免短笔画长时间停顿；单位为毫秒。
      const duration=Math.max(180,Math.min(800,length*0.9));
      const ratio=Math.min(1,(now-started)/duration);
      line.style.strokeDashoffset=String(length*(1-ratio));
      if(ratio>=1){line.style.strokeDasharray='';line.style.strokeDashoffset='';index++;started=null;}
      task.frame=requestAnimationFrame(animate);
    }
    task.frame=requestAnimationFrame(animate);
  }
  // 一旦设备启动，立即结束演示，让真实的分笔消息接管高亮。
  window.addEventListener('job-progress',event=>{
    if(event.detail.state==='waiting'||event.detail.state==='busy'){
      document.querySelectorAll('#strokePreview,#ideaSvg').forEach(cancel);
    }
  });
  window.StrokeAnimation={play,cancel};
})();
