// 设备每隔若干插补点发回逆解姿态；图像展示目标计算而非实物位置。
(() => {
 // 此模块接收 app.js 发出的 mechanism-trace 事件；detail 是 12 个坐标数字，按 [x,y] 配对成六个关节点。
 // element(name, attrs) 的参数分别是 SVG 标签名和属性表；init() 创建 SVG 结构，后续事件只更新线条和圆点坐标。
 // range 记录累计显示范围并生成 viewBox；图示是设备计算出的指令姿态，不是传感器测得的位置。

 const host=document.getElementById('mechanismView'), ns='http://www.w3.org/2000/svg';
 let svg=null, group=null, links=null, nodes=null, range=null;
 function element(name,attrs){const e=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;}
 function init(){
  host.innerHTML='';svg=element('svg',{role:'img','aria-label':'五连杆运动指令姿态，非实测位置'});
  group=element('g',{transform:'scale(1,-1)'});svg.appendChild(group);
  links=element('path',{fill:'none',stroke:'#a6654c','stroke-width':'2.4','stroke-linecap':'round','stroke-linejoin':'round'});group.appendChild(links);
  nodes=Array.from({length:6},()=>{let e=element('circle',{r:'1.8',fill:'#fffaf4',stroke:'#835d4a','stroke-width':'.8'});group.appendChild(e);return e;});
  host.appendChild(svg);
 }
 window.addEventListener('mechanism-trace',event=>{
  if(!svg)init();
  const a=event.detail,p=Array.from({length:6},(_,i)=>[a[2*i],a[2*i+1]]);
  const [A,B,C,D,H,T]=p;
  links.setAttribute('d',`M ${A} L ${C} L ${H} L ${D} L ${B} M ${C} L ${T} L ${H}`);
  nodes.forEach((n,i)=>{n.setAttribute('cx',p[i][0]);n.setAttribute('cy',p[i][1]);});
  const xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);
  if(!range) range=[Math.min(...xs)-12,Math.max(...xs)+12,Math.min(...ys)-12,Math.max(...ys)+12];
  else {range[0]=Math.min(range[0],...xs.map(x=>x-8));range[1]=Math.max(range[1],...xs.map(x=>x+8));range[2]=Math.min(range[2],...ys.map(y=>y-8));range[3]=Math.max(range[3],...ys.map(y=>y+8));}
  svg.setAttribute('viewBox',`${range[0]} ${-range[3]} ${range[1]-range[0]} ${range[3]-range[2]}`);
 });
 window.addEventListener('job-progress',e=>{if(e.detail.state==='waiting')range=null;});
})();
