# Three.js 浏览器运行库

展示页使用 Three.js r187 的 WebGL 渲染器与 OrbitControls，随仓库提供浏览器包及 MIT 授权文本。浏览器直接打开 HTML 即可，页面从本地文件加载运行库。

需要重建运行库时，将 [three-entry.mjs](three-entry.mjs) 复制到临时目录，在该目录运行：

```sh
npm install --save-exact three@0.187.0 esbuild@0.28.2
npx esbuild three-entry.mjs --bundle --format=iife --global-name=PlotclockThree --minify --legal-comments=inline --outfile=three.js
```

将输出的 `three.js` 放回此目录。项目三维网格由样机实拍与固件几何参数重建。第三方代码及使用条款见 [Three.js](https://github.com/mrdoob/three.js/tree/r187) · [MIT 授权文本](THREE_LICENSE.txt)。
