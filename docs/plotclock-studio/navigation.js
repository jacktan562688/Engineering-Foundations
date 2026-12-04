// 左侧导航跟随点击与滚动，顶部面包屑同步显示当前栏目。
(() => {
  // links 是左侧导航 DOM 节点，sections 是 href 对应的正文节点；滚动或点击后 setActive(index) 同步高亮和面包屑。
  // index 是数组中的栏目序号；requestAnimationFrame 把连续滚动事件合并到浏览器下一帧，减少重复计算。
  // [...集合] 是展开成新数组的写法，方便使用 map/forEach 等数组方法。

  const links = [...document.querySelectorAll('.sidebar a.nav[href^="#"]')];
  const sections = links.map(link => document.getElementById(link.getAttribute('href').slice(1)));
  const crumb = document.querySelector('.crumb');
  function setActive(index) {
    links.forEach((link, i) => {
      const selected = i === index;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (crumb && links[index]) {
      const label = [...links[index].childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent.trim()).join(' ').trim();
      crumb.replaceChildren(document.createTextNode('工作空间 '));
      const separator = document.createElement('span');
      separator.textContent = '/';
      crumb.append(separator, document.createTextNode(' ' + label));
    }
  }
  links.forEach((link, index) => link.addEventListener('click', () => setActive(index)));
  let scheduled = false;
  function syncToScroll() {
    scheduled = false;
    const threshold = Math.max(120, window.innerHeight * 0.3);
    let current = 0;
    sections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= threshold) current = index;
    });
    // 页面底部可能不足以把最后一节滚到阈值；此时选中最后一栏。
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = links.length - 1;
    setActive(current);
  }
  window.addEventListener('scroll', () => {
    if (!scheduled) { scheduled = true; requestAnimationFrame(syncToScroll); }
  }, {passive:true});
  window.addEventListener('resize', syncToScroll);
  syncToScroll();
})();
