// V4：各轴必须单独启用；其它已启用轴保持当前 PWM。
(() => {
 // 本页把网页输入的轴和脉宽命令送到 ESP32，再把设备回复转成页面状态。
 // port/writer/reader 管串口，values 保存当前正在保持的轴，records 保存浏览器本机的标定记录；pending 表示正在等设备回复。
 // IIFE 是立即执行函数，用来隔离本页变量；=> 是箭头函数，常用作按钮事件的短处理函数。

 const $=id=>document.getElementById(id),buttons=[...document.querySelectorAll('[data-record]')];
 let port=null,writer=null,reader=null,ready=false,values={},pending=false,buffer='',generation=0,launched=false;
 let records={};try{records=JSON.parse(localStorage.getItem('clock-calibration-v1')||'{}')||{};}catch(_){}
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 function status(t){$('calStatus').textContent=t;}
 // 从当前 axis、values 和 pending 重算表单状态；disabled 属性就是 DOM 对控件的禁用开关。
 function render(){
  const axis=$('axis').value, active=Object.hasOwn(values,axis), value=values[axis];
  $('calConnect').disabled=!!port;$('disconnectCal').disabled=!port;
  $('axis').disabled=pending;$('pulse').disabled=pending||active;
  $('arm').disabled=!ready||pending||active||!$('calConfirm').checked;
  $('off').disabled=!ready||pending||!active;
  $('minus').disabled=!ready||pending||!active;$('plus').disabled=!ready||pending||!active;
  $('calValue').textContent=active?value+' μs':'— μs';
  $('holdingStatus').textContent='保持信号：'+(Object.keys(values).map(k=>k+' '+values[k]+' μs').join(' · ')||'无');
  buttons.forEach(b=>{b.disabled=!active||pending||b.dataset.record[0]!==axis;$(b.dataset.record).textContent=records[b.dataset.record]===undefined?'未记录':records[b.dataset.record]+' μs';});
 }
 // t 是设备协议的一行命令；TextEncoder 编成串口字节，并在末尾补换行作为消息边界。
 async function send(t){if(!writer)throw Error('串口未连接');await writer.write(new TextEncoder().encode(t+'\n'));}
 // 所有操作命令共用这里：先设 pending 并刷新界面，再发送；后续设备回执会清除等待状态。
 async function command(t){
  if(pending)return;pending=true;render();status('等待设备确认…');const session=generation;
  setTimeout(()=>{if(session===generation&&pending)status('设备未回应；请停止操作并断开连接检查。');},4000);
  try{await send(t);}catch(e){pending=false;render();status('发送失败：'+e.message);}
 }
 // 按 session 代号持续读串口；将字节解码成文本，再逐行识别 CAL_READY/CAL_VALUE/CAL_OFF 等回复。
 async function read(session){
  try{
   while(port&&port.readable&&session===generation){
    reader=port.readable.getReader();const decoder=new TextDecoder();
    try{
     while(session===generation){const r=await reader.read();if(r.done)break;buffer+=decoder.decode(r.value,{stream:true});
      if(buffer.includes('>>>')&&!ready&&!launched){launched=true;await send('import calibration_device; calibration_device.run()');}
      const lines=buffer.split(/\r?\n/);buffer=lines.pop().slice(-500);
      for(const raw of lines){const line=raw.trim();
       if(line.startsWith('CAL_READY')){ready=line.startsWith('CAL_READY V4 ');status(ready?'已连接 V4；各轴请逐一手动启用。':'设备返回：'+line+'；请上传 V4 并重启 ESP32。');}
       const v=line.match(/^CAL_VALUE ([LRZ]) (\d+)$/);if(v){values[v[1]]=Number(v[2]);pending=false;status('已发送 '+v[1]+' '+v[2]+' μs；请观察实物。');}
       const off=line.match(/^CAL_OFF ([LRZ])$/);if(off){delete values[off[1]];pending=false;status(off[1]+' 已停止保持，注意机构可能移动。');}
       if(line.startsWith('CAL_ERR')||line.startsWith('CAL_LIMIT')){pending=false;status(line);}
       if(line.includes('ImportError'))status('缺少 calibration_device.py，请上传到 ESP32。');
       if(line.includes('Traceback')||/^(TypeError|ValueError|OSError):/.test(line)){ready=false;status('设备异常：'+line+'；请断开检查。');}
       render();
      }
     }
    }finally{reader.releaseLock();reader=null;}
   }
  }catch(e){if(session===generation){await close(false);status('连接中断：'+e.message);}}
 }
 // 断开时清除本次临时保持值并释放串口读写锁；quit=true 时先发退出命令。
 async function close(quit=true){
  ++generation;ready=false;values={};pending=false;
  if(writer){try{if(quit)await send('QUIT');writer.releaseLock();}catch(_){}writer=null;}
  if(reader)try{await reader.cancel();}catch(_){}
  if(port)try{await port.close();}catch(_){}
  port=null;buffer='';launched=false;render();
 }
 $('calConnect').addEventListener('click',async()=>{
  if(!navigator.serial){status('请使用 Chrome 或 Edge。');return;}
  try{port=await navigator.serial.requestPort();await port.open({baudRate:115200});writer=port.writable.getWriter();let session=++generation;render();read(session);await delay(1200);if(session===generation)await writer.write(new Uint8Array([3,3,2,13,10]));await delay(5000);if(session===generation&&!ready)status('启动超时：请检查串口及设备文件。');}
  catch(e){await close(false);status('连接失败：'+e.message);}
 });
 $('axis').addEventListener('change',()=>{$('pulse').value='';$('calConfirm').checked=false;render();});
 $('calConfirm').addEventListener('change',render);
 // 点击“启用轴”时读取下拉框和输入框；先验证为 500–2500 的整数，再组成 ARM 命令。
 $('arm').addEventListener('click',()=>{
  const axis=$('axis').value,raw=$('pulse').value.trim(),value=Number(raw);
  if(!ready||!$('calConfirm').checked||Object.hasOwn(values,axis))return;
  if(!raw||!Number.isInteger(value)||value<500||value>2500){status('请输入已实测的 500–2500 整数脉宽。');return;}
  command('ARM '+axis+' '+value);
 });
 for(const [id,sign] of [['minus','-'],['plus','+']])$(id).addEventListener('click',()=>{
  const axis=$('axis').value;if(!Object.hasOwn(values,axis))return;
  const reversed=(axis==='L'&&$('reverseL').checked)||(axis==='R'&&$('reverseR').checked);
  command('STEP '+axis+' '+(reversed?(sign==='+'?'-':'+'):sign));
 });
 $('off').addEventListener('click',()=>command('OFF '+$('axis').value));
 $('disconnectCal').addEventListener('click',async()=>{await close();status('已断开；舵机可能失去保持力。');});
 // 每个记录按钮的 data-record 指向一个标定字段；只保存当前启用轴对应的实测脉宽。
 buttons.forEach(b=>b.addEventListener('click',()=>{const axis=$('axis').value;if(Object.hasOwn(values,axis)&&b.dataset.record[0]===axis){records[b.dataset.record]=values[axis];try{localStorage.setItem('clock-calibration-v1',JSON.stringify(records));}catch(e){status('浏览器无法保存记录：'+e.message);}render();}}));
 $('clearRecords').addEventListener('click',()=>{records={};try{localStorage.removeItem('clock-calibration-v1');}catch(_){}render();});
 $('download').addEventListener('click',()=>{const content='小贱钟标定记录（单位：微秒；未自动验证）\n'+Object.entries(records).map(([k,v])=>k+': '+v).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));a.download='小贱钟标定记录.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
 render();
})();
