// 验证布局信息不会在进度更新时消失，也不会沿用上一次任务的结果。
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const listeners={};
class Element {
  constructor(){this.hidden=false;this.textContent='';this.style={};this.classList={toggle(){},add(){}};}
  after(node){this.next=node;}
  addEventListener(){}
  querySelectorAll(){return [];}
  setAttribute(){}
}
const ids=['progressPanel','progressTitle','progressDetail','progressBar','writeChar','strokePreview','ideaWrite','ideaSvg','drawWrite','drawSvg','eraseButton','progressClose'];
const elements=Object.fromEntries(ids.map(id=>[id,new Element()]));
const document={getElementById:id=>elements[id],createElement:()=>new Element()};
const window={addEventListener:(name,callback)=>{listeners[name]=callback;}};
vm.runInNewContext(fs.readFileSync('motion.js','utf8'),{document,window});
const emit=(name,detail)=>listeners[name]({detail});
emit('job-progress',{kind:'WRITE',state:'waiting'});
const label=elements.progressDetail.next;
assert.equal(label.hidden,true);
emit('job-placement',{scale:0.8,dx:-2.5,dy:3});
assert.equal(label.hidden,false);
assert.match(label.textContent,/80%/);
assert.match(label.textContent,/X -2\.5/);
assert.match(label.textContent,/Y \+3\.0/);
assert.match(label.textContent,/预览为原设计/);
emit('job-progress',{kind:'WRITE',state:'busy'});
emit('job-progress',{kind:'WRITE',state:'running',done:1,total:2});
assert.equal(label.hidden,false);
emit('job-progress',{kind:'WRITE',state:'waiting'});
assert.equal(label.hidden,true);
console.log('自动布局界面检查通过');
