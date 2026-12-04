(() => {
  const box = document.createElement('section');
  box.className = 'connection';
  box.innerHTML = `<div class="connection-info"><div>
    <strong>电脑 Wi-Fi 控制</strong>
    <p>电脑连接 PlotClock 热点后，输入 固定的网页控制密钥。</p>
    <form><label>网页控制密钥 <input name="key" type="password" maxlength="6" autocomplete="off"></label>
    <button class="outline" value="status">检查连接</button>
    <button class="outline" value="init" disabled>启用 A 点</button>
    <label>内置字 <select name="text">${[...'中一二三十0123456789'].map(c=>`<option>${c}</option>`).join('')}</select></label>
    <button class="outline" value="write" disabled>写字</button>
    <button class="outline" value="clock" disabled>写当前时间</button>
    </form><p role="status">等待连接</p>
    <p>自由画布、完整字库轨迹与实时机械预览目前使用 USB。</p>
  </div></div>`;
  document.querySelector('.connection').after(box);
  const form = box.querySelector('form');
  const status = box.querySelector('[role=status]');
  const buttons = [...form.querySelectorAll('button')];
  let connected = false, ready = false, busy = false;
  function render() {
    buttons[0].disabled = busy;
    buttons[1].disabled = busy || !connected;
    buttons[2].disabled = buttons[3].disabled = busy || !ready;
  }
  form.elements.key.addEventListener('input', () => { connected = ready = false; render(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const op = event.submitter?.value || 'status';
    if (op === 'init' && !connected || ['write','clock'].includes(op) && !ready) return;
    const key = form.elements.key.value.trim();
    if (!/^[0-9]{6}$/.test(key)) { status.textContent = '请输入 6 位网页控制密钥。'; return; }
    const command = {op};
    if (op === 'write') command.text = form.elements.text.value;
    if (op === 'clock') {
      const d = new Date();
      command.time = [d.getFullYear(), d.getMonth()+1, d.getDate(), (d.getDay()+6)%7, d.getHours(), d.getMinutes(), d.getSeconds()];
    }
    busy = true;
    ready = false;
    render();
    status.textContent = '等待设备响应…';
    try {
      const response = await fetch('/plotclock-api', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({key, command})});
      const result = await response.json();
      if (!result.ok) throw new Error(result.error === 'unauthorized' ? '网页控制密钥不正确。' : result.error);
      connected = form.elements.key.value.trim() === key;
      ready = connected && (op === 'init' || result.at_start_commanded === true);
      status.textContent = result.message;
    } catch (error) {
      connected = false;
      status.textContent = error.message;
    } finally { busy = false; render(); }
  });
})();
