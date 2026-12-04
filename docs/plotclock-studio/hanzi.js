// 汉字中心线预览：优先使用内置样例；其余字联网请求开源笔画数据。
(() => {
  // 用户输入汉字后 preview() 先发出网络请求，再把返回的笔画坐标规范化为 0~1；render() 把点列显示成 SVG。
  // requestId 是请求序号：若用户快速改字，旧请求即使较晚返回也会被忽略，避免旧结果覆盖新输入。
  // update() 汇总设备连接、标定、忙碌和确认框状态，统一控制按钮；自定义事件让其他模块通知这里状态变化。

  const input=document.getElementById('hanziInput');
  const svg=document.getElementById('strokePreview');
  const empty=document.getElementById('previewEmpty');
  const message=document.getElementById('hanziMessage');
  const writeButton=document.getElementById('writeChar');
  const eraseButton=document.getElementById('eraseButton');
  const confirmation=document.getElementById('startConfirmed');
  const eraseConfirmation=document.getElementById('eraseConfirmed');
  const defaults={
    '一':[[[0.1,0.5],[0.9,0.5]]],
    '二':[[[0.18,0.75],[0.82,0.75]],[[0.05,0.2],[0.95,0.2]]],
    '三':[[[0.12,0.85],[0.88,0.85]],[[0.2,0.5],[0.8,0.5]],[[0.05,0.15],[0.95,0.15]]],
    '十':[[[0.05,0.55],[0.95,0.55]],[[0.5,0.95],[0.5,0.05]]],
    '中':[[[0.1,0.75],[0.1,0.3],[0.9,0.3],[0.9,0.75],[0.1,0.75]],[[0.5,0.95],[0.5,0.05]]]
  };
  let current=null, requestId=0;
  // 把 deviceControl.state()、输入/确认状态归纳成提示文字和按钮 disabled 状态。
  function update() {
    const state=window.deviceControl.state();
    writeButton.disabled=!(current && state.connected && state.web2 && state.calibrated && !state.busy && confirmation.checked);
    eraseButton.disabled=!(state.connected && state.web2 && state.calibrated && state.erase && !state.busy && eraseConfirmation.checked);
    const info=document.getElementById('writeState');
    if (state.busy) info.textContent='任务运行中。请勿手动移动机构。';
    else if (!state.connected) info.textContent='请先连接设备；书写和擦除需要完成实物标定。';
    else if (!state.web2) info.textContent='当前设备是手动控制版；需上传新版 web_device.py 和标定文件。';
    else if (!state.calibrated) info.textContent='机械尚未标定，实际书写与擦除保持关闭。';
    else if (!confirmation.checked) info.textContent='执行前需核对笔尖真实起点及工具状态。';
    else info.textContent='已解锁已标定的功能。启动后设备将执行预检。';
  }
  function render(strokes) {
    svg.querySelectorAll('polyline').forEach(n=>n.remove());
    for (const stroke of strokes) {
      const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');
      line.setAttribute('points',stroke.map(([x,y])=>`${x*1024},${(1-y)*1024}`).join(' '));
      svg.appendChild(line);
    }
    empty.hidden=true;
    document.getElementById('replayHanzi').disabled=false;
    window.StrokeAnimation.play(svg);
    document.getElementById('strokeCount').textContent=strokes.length+' 笔';
    document.getElementById('strokeState').textContent='已生成';
  }
  async function loadStrokes(char) {
    if (defaults[char]) return defaults[char];
    const response=await fetch('https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/'+encodeURIComponent(char)+'.json');
    if (!response.ok) throw new Error('未找到「'+char+'」的笔画数据');
    const data=await response.json();
    if (!Array.isArray(data.medians)) throw new Error('「'+char+'」的笔画数据格式有误');
    const clamp=value=>Math.max(0,Math.min(1,value));
    return data.medians.map(stroke=>stroke.map(([x,y])=>[clamp(x/1024),clamp((y+124)/1024)]));
  }

  function arrange(glyphs) {
    if (glyphs.length===1) return glyphs[0];
    // 书写框为 54 × 37 mm。用相同的毫米边长缩放 x 和 y，保持方字比例。
    const gap=0.04;
    const width=Math.min((0.88-gap*(glyphs.length-1))/glyphs.length,0.9*37/54);
    const height=width*54/37;
    const left=(1-width*glyphs.length-gap*(glyphs.length-1))/2;
    const bottom=(1-height)/2;
    return glyphs.flatMap((strokes,index)=>strokes.map(stroke=>stroke.map(([x,y])=>[
      Number((left+index*(width+gap)+x*width).toFixed(4)),
      Number((bottom+y*height).toFixed(4))
    ])));
  }

  async function preview() {
    const id=++requestId, chars=Array.from(input.value.trim());
    current=null; confirmation.checked=false; update();
    if (chars.length<1 || chars.length>3 || chars.some(char=>!/^\p{Script=Han}$/u.test(char))) {
      message.textContent='请输入 1–3 个汉字，中间无需空格。'; return;
    }
    message.textContent='正在生成笔画轨迹…';
    try {
      const glyphs=await Promise.all(chars.map(loadStrokes));
      if(id!==requestId) return;
      const plain=document.getElementById('hanziStyle').value==='plain';
      if (glyphs.some(strokes=>!strokes.length || strokes.some(stroke=>stroke.length<2))) {
        throw new Error('部分汉字没有可书写的笔画');
      }
      const strokes=arrange(plain ? glyphs.map(group=>group.map(stroke=>window.HanziPlain.simplify(stroke))) : glyphs);
      if (strokes.length>40 || strokes.some(stroke=>stroke.length>256)) {
        throw new Error('整组最多 40 笔且每笔最多 256 点，请减少字数、换简单的字或选简洁单线');
      }
      current=strokes; render(strokes); update();
      message.textContent=chars.length===1 ? '已生成单字轨迹。' : '已将 '+chars.length+' 个字横向居中排布，按从左到右的顺序书写。';
    } catch(error) {
      if(id!==requestId) return;
      message.textContent='无法生成：'+error.message+'。也可尝试内置示例。';
    }
  }
  input.addEventListener('input',()=>{window.StrokeAnimation.cancel(svg);document.getElementById('replayHanzi').disabled=true;requestId++; current=null; svg.querySelectorAll('polyline').forEach(n=>n.remove());empty.hidden=false;document.getElementById('strokeCount').textContent='—';document.getElementById('strokeState').textContent='等待输入';update();});
  document.getElementById('replayHanzi').addEventListener('click',()=>window.StrokeAnimation.play(svg));
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();preview();}});
  document.getElementById('previewChar').addEventListener('click',preview);
  document.getElementById('hanziStyle').addEventListener('change',()=>{if(input.value.trim())preview();});
  document.querySelectorAll('[data-suggest]').forEach(button=>button.addEventListener('click',()=>{input.value=button.dataset.suggest;preview();}));
  confirmation.addEventListener('change',update);
  eraseConfirmation.addEventListener('change',update);
  window.addEventListener('device-state',update);
  window.addEventListener('motion-intent',()=>{confirmation.checked=false;eraseConfirmation.checked=false;update();});
  // 确认后把 preview 生成的 strokes 交给主控；主控负责设备能力检查、串口发送和进度事件。
  writeButton.addEventListener('click',async()=>{
    if(!current || !confirmation.checked)return;
    try { await window.deviceControl.run('WRITE '+JSON.stringify(current)); confirmation.checked=false; update(); }
    catch(error){message.textContent='无法执行：'+error.message;}
  });
  eraseButton.addEventListener('click',async()=>{
    if(!eraseConfirmation.checked)return;
    try { await window.deviceControl.run('ERASE');eraseConfirmation.checked=false;update(); }
    catch(error){message.textContent='无法擦除：'+error.message;}
  });
  update();
})();
