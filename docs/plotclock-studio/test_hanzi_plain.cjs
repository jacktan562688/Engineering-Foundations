const assert=require('node:assert/strict');
const {simplify}=require('./hanzi_plain.js');
// 对近乎直线的短抖动做简化，同时原始输入不被修改。
const line=[[0,0.5],[0.25,0.502],[0.5,0.498],[1,0.5]];
assert.deepEqual(simplify(line),[[0,0.5],[1,0.5]]);
assert.equal(line.length,4);
// 典型的转折与钩画应保持；不能裁掉笔画终点。
const hook=[[0.1,0.9],[0.1,0.3],[0.24,0.3],[0.28,0.4]];
assert.deepEqual(simplify(hook),hook);
const dot=[[0.3,0.6],[0.31,0.59]];
assert.deepEqual(simplify(dot),dot);
assert.throws(()=>simplify([[0,0],[NaN,1]]));
console.log('汉字简洁笔画检查通过');
