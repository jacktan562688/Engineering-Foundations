// 浏览器通过 Web Serial 与现有 ESP32 hold_device.py 通信。
// 舵机没有位置反馈：显示的数字来自设备返回的 PWM 脉宽指令。
(() => {
  // IIFE（立即调用函数）把变量关在本文件内部，避免和其他脚本重名；箭头函数常用来写短回调。
  // 主流程：按钮/键盘事件 → held 保存“按住了哪个轴、哪个方向” → 定时器组装串口命令 → 设备回传文本 → 更新页面并发出自定义事件。
  // $ 是小工具函数：传入 HTML 元素的 id 字符串，返回对应 DOM 节点；DOM 就是浏览器中的页面对象。

  'use strict';
  // 这个短箭头函数接收 id 字符串并返回 DOM 节点；之后用 $('statusText') 读写页面元素。
  const $ = id => document.getElementById(id);
  const connectButton = $('connect'), disconnectButton = $('disconnect');
  const controlButtons = [...document.querySelectorAll('[data-axis]')];
  const keys = { a:['L','-'], d:['L','+'], j:['R','-'], l:['R','+'], w:['Z','+'], s:['Z','-'] };
  const held = new Map();
  let port = null, writer = null, reader = null, connected = false;
  let input = '', launching = false, generation = 0, sending = false, timer = null;
  let features = {web2:false, calibrated:false, erase:false, hold:false, screen:false}, busy = false;
  // 把连接/忙碌/设备能力打包在事件 detail 里，让 clock_ui 等界面模块都能订阅同一份状态。
  const emitState = () => window.dispatchEvent(new CustomEvent('device-state', {detail:{connected, busy, ...features}}));
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  // message 是要显示的提示，ready 表示设备协议已握手；函数同时更新文字、徽章和按钮可用状态。
  function status(message, ready = false) {
    $('statusText').textContent = message;
    $('stateBadge').textContent = ready ? '已连接' : (port ? '连接中' : '未连接');
    $('stateBadge').classList.toggle('ready', ready);
    controlButtons.forEach(button => button.disabled = !ready || busy);
  }
  function stopHolding() {
    held.clear();
    controlButtons.forEach(button => button.classList.remove('pressed'));
  }
  // 参数分别是按键来源、轴名、方向和是否按下；held 是 Map，记录所有仍按住的来源，松开时按 id 删除。
  function setHeld(id, axis, direction, active) {
    if (active && connected && !busy) { if (!held.has(id)) window.dispatchEvent(new Event('motion-intent')); held.set(id, [axis, direction]); }
    else held.delete(id);
    controlButtons.forEach(button => {
      button.classList.toggle('pressed', [...held.values()].some(v => v[0] === button.dataset.axis && v[1] === button.dataset.dir));
    });
  }
  // text 是要发给 ESP32 的命令字符串；TextEncoder 把文字变成串口需要的 UTF-8 字节。
  async function send(text) {
    if (!writer) throw new Error('串口未连接');
    await writer.write(new TextEncoder().encode(text));
  }
  // session 是连接代号；每次断开/重连都会改变 generation，旧读取循环看到代号不符就退出。
  async function startReading(session) {
    try {
      while (port && port.readable && session === generation) {
        reader = port.readable.getReader();
        const decoder = new TextDecoder();
        try {
          while (session === generation) {
            const { value, done } = await reader.read();
            if (done) break;
            if (!value) continue;
            input += decoder.decode(value, { stream:true });
            if (!launching && input.includes('>>>')) {
              launching = true;
              await send("__import__('web_device').run() if 'web_device.py' in __import__('os').listdir() else __import__('hold_device').run()\r\n");
            }
            if (!connected && input.includes('READY:')) {
              connected = true; status('设备已就绪；各舵机首次启用可能突然转动。', true); emitState();
            }
            if (input.includes('ImportError')) status('设备未找到 hold_device.py，请先用 Thonny 上传该文件。');
            // 串口数据可能分多次到达；先累积 input，再按换行拆成完整消息，末尾不完整部分留到下一批。
            const lines = input.split(/\r?\n/);
            input = lines.pop().slice(-512);
            for (const line of lines) {
              if (line.includes('READY:') && line.includes('WEB2')) {
                features = {web2:true, calibrated:/CAL=1/.test(line), erase:/ERASE=1/.test(line), hold:/HOLD=1/.test(line), screen:/SCREEN=1/.test(line)}; emitState();
              }
              if (/^BUSY /.test(line)) { busy=true; controlButtons.forEach(button => button.disabled = true); stopHolding(); emitState(); window.dispatchEvent(new CustomEvent('job-progress',{detail:{kind:line.trim().split(' ')[1],done:0,total:0,state:'busy'}})); }
              if(line === 'HOLD_OK' || line.startsWith('HOLD_ERROR ')) window.dispatchEvent(new CustomEvent('hold-result',{detail:{ok:line==='HOLD_OK',message:line}}));
              if(line.startsWith('SCREEN_ERROR')) { features.screen=false; emitState(); }
              if(/^CHAR_(OK|ERROR) /.test(line)) window.dispatchEvent(new CustomEvent('character-result',{detail:line.trim()}));
              if(line.trim()==='RETURNING') window.dispatchEvent(new CustomEvent('job-progress',{detail:{kind:'WRITE',state:'returning'}}));
              const placement=line.trim().match(/^PLACEMENT\s+(\S+)\s+(\S+)\s+(\S+)$/);
              if(placement){
                const [scale,dx,dy]=placement.slice(1).map(Number);
                if(Number.isFinite(scale)&&scale>0&&Number.isFinite(dx)&&Number.isFinite(dy))
                  window.dispatchEvent(new CustomEvent('job-placement',{detail:{scale,dx,dy}}));
              }
              if(line.startsWith('RTC_OK ') || line.startsWith('RTC_ERROR ')) window.dispatchEvent(new CustomEvent('rtc-result',{detail:{ok:line.startsWith('RTC_OK '),message:line.trim()}}));
              const progress=line.trim().match(/^PROGRESS (WRITE|ERASE) (\d+) (\d+)$/);
              if(progress) window.dispatchEvent(new CustomEvent('job-progress',{detail:{kind:progress[1],done:Number(progress[2]),total:Number(progress[3]),state:'running'}}));
              if (/^(DONE|ERROR) /.test(line)) { busy=false; stopHolding(); controlButtons.forEach(button => button.disabled = !connected); const unavailable=/^ERROR (WRITE|CLOCK) .*(outside bounds|Unreachable triangle|servo pulse outside configured limits)/i.test(line); const message=unavailable?'轨迹包含模型无法到达的点；请检查机构当前位置，并调整图案、避开左下角。':line.trim(); $('statusText').textContent=message; emitState(); window.dispatchEvent(new CustomEvent('job-progress',{detail:{kind:line.trim().split(' ')[1],state:line.startsWith('DONE')?'done':'error',message}})); }
              if(line.startsWith('TRACE ')){
                const numbers=line.slice(6).trim().split(/\s+/).map(Number);
                if(numbers.length===12 && numbers.every(Number.isFinite)) window.dispatchEvent(new CustomEvent('mechanism-trace',{detail:numbers}));
              }
              const match = line.trim().match(/^([LRZ])\s+(\d+)(?:\s+(LIMIT))?$/);
              if (match) {
                $('val' + match[1]).textContent = match[2];
                if (match[3]) $('statusText').textContent = match[1] + ' 已达到程序脉宽边界。';
              }
            }
          }
        } finally { reader.releaseLock(); reader = null; }
      }
    } catch (error) {
      if (session === generation) { await cleanup(false); status('串口连接中断：' + error.message); }
    }
  }
  // 收尾会先使旧 session 失效，再释放读写锁和端口；sendQuit 决定是否额外通知设备退出。
  async function cleanup(sendQuit = true) {
    ++generation; connected = false; launching = false; busy=false; features={web2:false,calibrated:false,erase:false}; stopHolding(); emitState();
    if (writer) {
      if (sendQuit) { try { await send('QUIT\r\n'); await sleep(100); } catch (_) {} }
      try { writer.releaseLock(); } catch (_) {} writer = null;
    }
    if (reader) { try { await reader.cancel(); } catch (_) {} }
    if (port) { try { await port.close(); } catch (_) {} port = null; }
    input = ''; connectButton.disabled = false; disconnectButton.disabled = true;
    controlButtons.forEach(button => button.disabled = true);
  }
  // 点击事件注册一个异步回调：浏览器授权串口 → 打开端口 → 启动读取 → 发送 REPL 唤醒字节 → 等待 READY。
  connectButton.addEventListener('click', async () => {
    if (!('serial' in navigator)) { status('当前浏览器不支持串口，请使用 Chrome 或 Edge。'); return; }
    connectButton.disabled = true;
    try {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate:115200 });
      writer = port.writable.getWriter();
      const session = ++generation;
      disconnectButton.disabled = false; status('正在等待 ESP32 响应…');
      startReading(session);
      await sleep(1200);
      if (session !== generation) return;
      await send('\x03\x03\x02\r\n');
      await sleep(1800);
      if (session === generation && !launching) await send('\x03\x03\x02\r\n');
      await sleep(5000);
      if (session === generation && !connected) {
        await cleanup(false);
        status('连接超时：请确认设备文件、串口，并关闭 Thonny 后重试。');
      }
    } catch (error) {
      await cleanup(false);
      status(error.name === 'NotFoundError' ? '未选择串口，可重新连接。' : '连接失败：' + error.message);
    }
  });
  disconnectButton.addEventListener('click', async () => { await cleanup(); status('已断开。舵机可能失去保持力。'); });
  controlButtons.forEach(button => {
    const id = 'pointer:' + button.dataset.axis + button.dataset.dir;
    button.addEventListener('pointerdown', event => {
      event.preventDefault(); button.setPointerCapture(event.pointerId);
      setHeld(id, button.dataset.axis, button.dataset.dir, true);
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach(name => button.addEventListener(name, () => setHeld(id, null, null, false)));
  });
  // event 是浏览器提供的键盘事件对象；只在焦点不在输入框时处理控制键，避免打字时误动机构。
  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (!keys[key] || event.ctrlKey || event.altKey || event.metaKey || event.target.matches('input, textarea, select')) return;
    if (connected) event.preventDefault();
    setHeld('key:' + key, ...keys[key], true);
  });
  window.addEventListener('keyup', event => {
    const key = event.key.toLowerCase();
    if (keys[key]) setHeld('key:' + key, null, null, false);
  });
  window.addEventListener('blur', stopHolding);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopHolding(); });
  navigator.serial?.addEventListener('disconnect', async event => {
    if (event.target === port) { await cleanup(false); status('USB 已断开，请检查设备连接。'); }
  });
  // 最多保留一个发送中的任务，避免长按产生大量积压指令。
  // 每 30 ms 检查一次按住状态；sending 锁避免上一次异步写入尚未完成时又堆一批命令。
  timer = setInterval(async () => {
    if (!connected || busy || sending || !held.size) return;
    const commands = [];
    for (const axis of ['L','R','Z']) {
      const dirs = new Set([...held.values()].filter(v => v[0] === axis).map(v => v[1]));
      if (dirs.size === 1) {
        const direction = [...dirs][0];
        // 首页的左右舵机方向按用户实机观察反转；Z 方向保持原样。
        const actual = (axis === 'L' || axis === 'R') ? (direction === '+' ? '-' : '+') : direction;
        commands.push(axis + ' ' + actual + '\n');
      }
    }
    if (!commands.length) return;
    sending = true;
    try { await send(commands.join('')); }
    catch (error) { await cleanup(false); status('发送失败：' + error.message); }
    finally { sending = false; }
  }, 30);
  // 公开给其他 UI 模块调用的命令接口；各方法先检查共享状态，再把字符串协议交给 send()。
  window.deviceControl = {
    state: () => ({connected,busy,...features}),
    // mode 只能是 ble/wifi；请求设备切换后主动清理 USB 会话，因为无线模式接管连接。
    wireless: async mode => {
      if (!connected || !features.web2 || busy || sending || held.size) throw new Error('请先连接设备并停止其他操作');
      if (!['ble','wifi'].includes(mode)) throw new Error('未知无线模式');
      stopHolding();
      await send('WIRELESS '+mode.toUpperCase()+'\n');
      await sleep(300);
      await cleanup(false);
      status('无线模式已请求；查看 OLED 密钥，并使用对应的手机连接方法。');
    },
    character: async value => {
      if (!connected || !features.screen || busy || sending || held.size) throw new Error('屏幕未就绪或设备正忙');
      if (!['cat','frieren','gojo','mikoto','asuka','rei'].includes(value)) throw new Error('未知角色');
      await send('CHAR '+value+'\n');
    },
    mood: async (value) => {
      if (!connected || !features.screen || busy || sending || held.size) return false;
      if (!['happy','tired','focus','excited'].includes(value)) return false;
      await send('MOOD '+value+'\n'); return true;
    },
    // values 是 [左轴, 右轴, 高度轴] 的三个 PWM 微秒整数，校验通过后拼成 HOLD 命令。
    hold: async (values) => {
      if (!connected || !features.web2 || !features.hold || busy || sending || held.size) throw new Error('设备未就绪或不支持三轴保持');
      if (!Array.isArray(values) || values.length!==3 || values.some(v=>!Number.isInteger(v)||v<500||v>2500)) throw new Error('请输入 500–2500 的整数脉宽');
      stopHolding(); window.dispatchEvent(new Event('motion-intent'));
      await send('HOLD '+values.join(' ')+'\n');
    },
    syncClock: async () => {
      if (!connected || !features.web2 || busy || sending || held.size) throw new Error('设备未就绪或正在操作');
      const d=new Date(); const fields=[d.getFullYear(),d.getMonth()+1,d.getDate(),(d.getDay()+6)%7,d.getHours(),d.getMinutes(),d.getSeconds()];
      await send('RTC '+fields.join(' ')+'\n');
    },
    // command 是 CLOCK、ERASE 或 WRITE 加轨迹数据；先锁定 busy，再发送，防止同时启动多个任务。
    run: async command => {
      if (!connected || !features.web2 || !features.calibrated || busy) throw new Error('设备未就绪或机械尚未标定');
      if (command === 'ERASE' && !features.erase) throw new Error('擦除路径尚未标定');
      stopHolding(); window.dispatchEvent(new Event('motion-intent')); busy=true; controlButtons.forEach(button => button.disabled = true); emitState(); window.dispatchEvent(new CustomEvent('job-progress',{detail:{kind:command.split(' ')[0],state:'waiting'}}));
      try { await send(command + '\n'); }
      catch (error) { busy=false; controlButtons.forEach(button => button.disabled = !connected); emitState(); throw error; }
    }
  };
  // 时间卡片仅展示电脑本地时间，不表示 ESP32 已校时。
  function clock() { const d = new Date(); $('clockDisplay').textContent = String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); }
  clock(); setInterval(clock, 1000);
  if (!('serial' in navigator)) status('请用 Chrome 或 Edge 打开本页，以使用串口连接。');
})();
