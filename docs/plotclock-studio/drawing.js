// 浏览器手绘路径：归一化坐标 0~1，y 轴向上，设备端再缩放到标定书写框。
(() => {
  // strokes 是二维笔画数据：每一笔是一组 [x,y] 点，坐标缩放到 0~1；active 指正在拖动的一笔。
  // pointer 记住当前鼠标/触控笔的 pointerId，避免多个指针同时改同一笔；render 把数据重新画成 SVG。
  // 最后将坐标舍入后 JSON 序列化，经 deviceControl.run 发送；SVG 是网页可缩放的矢量图形节点。

  'use strict';
  const $=id=>document.getElementById(id), svg=$('drawSvg'), empty=$('drawEmpty');
  const confirm=$('drawConfirm'), write=$('drawWrite'), message=$('drawStatus');
  const strokes=[]; let active=null, pointer=null;
  const ns='http://www.w3.org/2000/svg';
  // event.clientX/Y 是屏幕像素位置；转换到 SVG 坐标后再归一化，便于不同屏幕尺寸复用同一组数据。
  function point(event){
    // getScreenCTM 适应 SVG 在任意屏幕和滚动位置的实际显示尺寸。
    const p=svg.createSVGPoint(); p.x=event.clientX; p.y=event.clientY;
    const local=p.matrixTransform(svg.getScreenCTM().inverse());
    const bound=n=>Math.max(0,Math.min(1,n));
    return [bound(local.x/1024),bound(1-local.y/1024)];
  }
  // render 从 strokes 数据重画每一条 polyline；DOM 样式不是数据来源，真正保存的笔画在数组里。
  function render(){
    svg.querySelectorAll('polyline').forEach(node=>node.remove());
    for(const stroke of strokes){
      const path=document.createElementNS(ns,'polyline');
      path.setAttribute('points',stroke.map(([x,y])=>`${x*1024},${(1-y)*1024}`).join(' '));
      svg.appendChild(path);
    }
    empty.hidden=strokes.length>0;
    $('drawCount').textContent=strokes.length+' 笔 · 最多 40 笔';
    $('drawUndo').disabled=strokes.length===0;
    $('drawClear').disabled=strokes.length===0;
    update();
  }
  function update(){
    const state=window.deviceControl.state();
    write.disabled=!(strokes.length && state.connected && state.web2 && state.calibrated && !state.busy && confirm.checked && !active);
    message.textContent=state.busy?'任务运行中，请勿移动机构。':!state.connected?'请连接设备并完成机械标定。':!state.web2?'请先上传新版设备程序。':!state.calibrated?'机械尚未标定，目前可以先绘图预览。':!confirm.checked?'执行前请确认真实起点和工具状态。':'提交后设备将预检整条路径。';
  }
  // add(event) 只接受当前 pointer 的移动事件；采样距离太近就跳过，限制点数和发往设备的数据量。
  function add(event){
    if(!active||event.pointerId!==pointer)return;
    const next=point(event),last=active[active.length-1];
    // 合并非常近的点，控制串口消息长度和小型设备内存。
    if(active.length<256 && strokes.reduce((sum,stroke)=>sum+stroke.length,0)<600 && Math.hypot(next[0]-last[0],next[1]-last[1])>=0.006){active.push(next);render();}
    else if(strokes.reduce((sum,stroke)=>sum+stroke.length,0)>=600){message.textContent='已达到 600 个采样点，请撤销部分笔画后继续。';}
  }
  svg.addEventListener('pointerdown',event=>{
    if(window.deviceControl.state().busy||active||event.button!==0)return;
    if(strokes.length>=40||strokes.reduce((sum,stroke)=>sum+stroke.length,0)>=600){message.textContent='已达到画布容量，请撤销或清空后继续。';return;}
    event.preventDefault();pointer=event.pointerId;active=[point(event)];strokes.push(active);
    confirm.checked=false;svg.setPointerCapture(pointer);render();
  });
  svg.addEventListener('pointermove',add);
  function finish(event){
    if(!active||event.pointerId!==pointer)return;
    add(event);
    // 单击没有形成可执行线段，舍弃该笔并提示用户。
    if(active.length<2){strokes.pop();active=null;pointer=null;render();message.textContent='请拖动鼠标形成一条笔画。';return;}
    active=null;pointer=null;render();
  }
  svg.addEventListener('pointerup',finish);
  svg.addEventListener('pointercancel',event=>{if(active&&event.pointerId===pointer){strokes.pop();active=null;pointer=null;render();}});
  svg.addEventListener('lostpointercapture',event=>{if(active&&event.pointerId===pointer)finish(event);});
  $('drawUndo').addEventListener('click',()=>{if(active)return;strokes.pop();confirm.checked=false;render();});
  $('drawClear').addEventListener('click',()=>{if(active)return;strokes.length=0;confirm.checked=false;render();});
  confirm.addEventListener('change',update);
  window.addEventListener('device-state',update);
  window.addEventListener('motion-intent',()=>{confirm.checked=false;update();});
  write.addEventListener('click',async()=>{
    if(!strokes.length||!confirm.checked||active)return;
    const compact=strokes.map(s=>s.map(p=>p.map(n=>Number(n.toFixed(4)))));
    try{await window.deviceControl.run('WRITE '+JSON.stringify(compact));confirm.checked=false;update();}
    catch(error){message.textContent='无法执行：'+error.message;}
  });
  render();
})();
