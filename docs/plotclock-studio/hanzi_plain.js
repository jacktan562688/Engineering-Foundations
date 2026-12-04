// 把接近直线的细小摆动简化成单线；以实际书写框的毫米为尺度。
(function(root){
  // simplify(stroke, width, height, tolerance)：stroke 是 [x,y] 点列，width/height 把比例坐标换成毫米尺度，tolerance 是允许偏离直线的距离。
  // 这里用 Douglas–Peucker 思路递归保留偏离较大的点，减少设备要处理的点数；Set 用来避免同一点重复保留。
  // root 是浏览器的 window 或其他运行环境的 globalThis，因此模块可通过 HanziPlain.simplify 复用。

  'use strict';
  function simplify(stroke, width=54, height=37, tolerance=0.35) {
    if (!Array.isArray(stroke) || stroke.length<2) throw new Error('笔画至少需要两个点');
    const points=stroke.map(p=>{
      if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)) throw new Error('笔画坐标无效');
      return [p[0],p[1]];
    });
    const keep=new Set([0,points.length-1]), stack=[[0,points.length-1]];
    while(stack.length){
      const [a,b]=stack.pop(),x0=points[a][0]*width,y0=points[a][1]*height;
      const dx=(points[b][0]-points[a][0])*width,dy=(points[b][1]-points[a][1])*height,den=dx*dx+dy*dy;
      let best=-1,dist=tolerance*tolerance;
      for(let i=a+1;i<b;i++){
        const x=points[i][0]*width-x0,y=points[i][1]*height-y0;
        const t=den?Math.max(0,Math.min(1,(x*dx+y*dy)/den)):0;
        const d=(x-t*dx)**2+(y-t*dy)**2;
        if(d>dist){dist=d;best=i;}
      }
      if(best!==-1){keep.add(best);stack.push([a,best],[best,b]);}
    }
    return [...keep].sort((a,b)=>a-b).map(i=>points[i]);
  }
  const api={simplify};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  else root.HanziPlain=api;
})(typeof window!=='undefined'?window:globalThis);
