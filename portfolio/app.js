const works = [
  {
    id: 'skyline', type: 'demo', icon: 'game', badge: '在线试玩',
    title: '天际线 Skyline', caption: '赛车游戏 · 车库与改装交互',
    hint: '选一辆车进入改装，拖动查看车身，换漆或更换部件后试驾。'
  },
  {
    id: 'delivery', type: 'doc', icon: 'document', badge: 'PDF',
    title: '楼间速递', caption: '配送模拟 · 任务与路线设计',
    pages: ['开场','主菜单','游戏背景','灵感与机制','玩法目标','配送流程','物品与尺寸','订单与计分','豪宅教学','豪宅关卡','公寓配送','公寓关卡','酒店规划','办公区规划','多人玩法','角色与任务','版本路线图','结语']
  },
  {
    id: 'film', type: 'film', icon: 'video', duration: '02:59',
    title: '野苑 · 景德镇综合体', caption: 'Twinmotion · 建筑建模与漫游',
    hint: '从庭院走进沿街店铺与展厅，跟随镜头穿过景德镇的砖墙、树影与连廊。'
  },
  {
    id: 'breaker', type: 'doc', icon: 'document', badge: 'PDF', duration: '04:29',
    title: '破障者', caption: '无障碍解谜 · 场景与关卡设计',
    hint: '《破障者 1.0》实机演示。跟随 001 号机器人穿过太空控制室，在地铁站寻找无障碍通路。',
    cover: 'media/breaker/01.webp',
    pages: ['封面','开发流程','故事背景','设计理念','基础操作','关卡机制','角色设计','太空控制室','太空控制室','地铁站入口','入口解谜','地铁站厅','站厅解谜','地铁站台','结语']
  },
  {
    id: 'build', type: 'doc', icon: 'slide', badge: 'PPT', duration: '12:36',
    title: '拆东补西', caption: '智慧建构游戏 · 比赛汇报',
    hint: '走进体素老街，拆下旧材料，搭起桥面和坡道，完成街坊的改造委托。',
    pages: ['封面','游戏定位','故事设计','故事设计','故事设计','故事设计','核心玩法','核心玩法','核心玩法','核心玩法','验收与评分','验收与评分','关卡递进','关卡递进','工具与成长','重玩价值','视听设计','视听设计','主题表达']
  }
];

const $ = selector => document.querySelector(selector);
const viewer = $('#viewer');
const content = $('#content');
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const number = n => String(n).padStart(2, '0');
const cover = item => item.cover || 'media/covers/' + item.id + '.webp';
const formats = $('#formats');
let filter = 'all';

for (const item of works) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.dataset.type = item.type === 'doc' && item.duration ? 'doc film' : item.type;
  card.dataset.project = item.id;
  card.setAttribute('aria-haspopup', 'dialog');
  card.innerHTML = `
    <span class="picture">
      <img src="${cover(item)}" width="800" height="450" alt="">
      <span class="badge">
        ${item.badge ? icon(item.icon) + item.badge : ''}${item.pages ? ' · ' + item.pages.length + ' 页' : ''}
        ${item.duration ? '<span class="duration">' + icon('video') + item.duration + '</span>' : ''}
      </span>
    </span>
    <span class="card-title">${item.title}${icon('arrow')}</span>
    <span class="caption">${item.caption}</span>`;
  card.addEventListener('click', () => show(item));
  $('.works-grid').append(card);
}

for (const button of document.querySelectorAll('[data-filter]')) {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    for (const other of document.querySelectorAll('[data-filter]')) {
      other.setAttribute('aria-pressed', other === button);
    }
    let count = 0;
    for (const card of document.querySelectorAll('.card')) {
      card.hidden = filter !== 'all' && !card.dataset.type.split(' ').includes(filter);
      if (!card.hidden) count++;
    }
    $('#count').textContent = number(count);
    $('#status').textContent = button.textContent + '，共 ' + count + ' 件作品';
  });
}

function show(item) {
  clearContent();
  viewer.className = item.type;
  updateSizeControl();
  $('#viewer-title').textContent = item.title;
  $('#full').hidden = item.type === 'about';
  formats.hidden = !(item.pages && item.duration);
  if (item.pages || item.duration) {
    if (item.pages) reader(item);
    if (item.duration) {
      content.insertAdjacentHTML('beforeend', `<div class="player" hidden>
        <video controls playsinline preload="none" controlslist="nodownload" poster="${cover(item)}" aria-label="${item.title}，${item.caption}"></video>
        <p class="hint">${item.hint}</p>
      </div>`);
    }
    const select = mode => {
      const playing = mode === 'film';
      viewer.classList.toggle('film', playing);
      viewer.classList.toggle('doc', !playing);
      for (const button of formats.children) {
        button.setAttribute('aria-pressed', button.dataset.mode === mode);
      }
      if (item.pages) $('.reader').hidden = playing;
      if (item.duration) {
        const video = $('video');
        $('.player').hidden = !playing;
        if (playing) {
          if (!video.hasAttribute('src')) video.src = 'media/' + item.id + '.mp4';
          video.play().catch(() => {}); // The native play button stays available.
        } else video.pause();
      }
    };
    if (!formats.hidden) {
      formats.querySelector('[data-mode=doc]').textContent = item.badge === 'PPT' ? '汇报 PPT' : '游戏说明';
      for (const button of formats.children) button.onclick = () => select(button.dataset.mode);
    }
    select(filter === 'film' ? 'film' : item.type);
  }
  if (item.type === 'demo') {
    content.innerHTML = `<iframe src="skyline.html" title="天际线赛车改装与试驾" allowfullscreen></iframe>
      <p class="hint">${item.hint}</p>`;
  }
  if (item.type === 'about') {
    content.innerHTML = `<article class="profile">
      <p class="eyebrow" lang="en">SHI YIRONG</p>
      <h3>你好，我是施艺融。</h3>
      <p>我关注游戏交互、关卡设计和三维空间体验，也会用 AI 辅助编写原型，把设计想法做成可以操作的界面。</p>
      <p>在《破障者》里，我从机器人的视角观察地铁站里的通行障碍。在《天际线》里，我把选车、改装和试驾连起来，让每次选择都能在赛道上得到反馈。</p>
      <button class="browse" type="button">浏览作品 ${icon('arrow')}</button>
    </article>`;
    $('.browse').onclick = () => {
      viewer.close();
      $('#works').scrollIntoView();
    };
  }
  viewer.showModal();
}

$('#bio').onclick = () => show({type: 'about', title: '关于我'});
$('#dismiss').onclick = () => viewer.close();
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const {left, top, right, bottom} = viewer.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) viewer.close();
});
viewer.addEventListener('close', () => {
  // A new project may have opened before this asynchronous event arrived.
  if (viewer.open) return;
  clearContent();
  viewer.className = '';
  updateSizeControl();
});

function clearContent() {
  const video = content.querySelector('video');
  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  viewer.onkeydown = null;
  for (const button of formats.children) button.onclick = null;
  content.replaceChildren();
}

// Native dialogs cannot themselves enter Fullscreen. Expand inside the viewport,
// which also works when iOS or an embedding page restricts the Fullscreen API.
function updateSizeControl() {
  const large = viewer.classList.contains('large');
  $('#full').setAttribute('aria-label', large ? '退出全屏' : '全屏');
  $('#full').innerHTML = icon(large ? 'shrink' : 'expand');
}
$('#full').onclick = () => {
  viewer.classList.toggle('large');
  updateSizeControl();
};

function reader(item) {
  const total = item.pages.length;
  const source = n => 'media/' + item.id + '/' + number(n) + '.webp';
  let page = 1;
  let zoom = 1;
  content.innerHTML = `<div class="reader">
    <div class="paper" tabindex="0" role="region" aria-label="文档预览，使用左右方向键翻页">
      <div class="sheet"><img alt="" draggable="false"></div>
    </div>
    <div class="controls">
      <select id="jump" aria-label="跳到指定页">${item.pages.map((label, i) => `<option>${number(i+1)}　${label}</option>`).join('')}</select>
      <div class="pager">
        <button type="button" class="icon" id="previous" aria-label="上一页">${icon('next')}</button>
        <span aria-live="polite" id="page"></span>
        <button type="button" class="icon" id="next-page" aria-label="下一页">${icon('next')}</button>
      </div>
      <div class="zoom">
        <button type="button" class="icon" aria-label="缩小" id="minus">−</button>
        <button type="button" id="scale" aria-label="恢复原始比例"></button>
        <button type="button" class="icon" aria-label="放大" id="plus">+</button>
      </div>
    </div></div>`;
  const paper = $('.paper');
  const image = $('.sheet img');
  const jump = $('#jump');
  function resize(value) {
    zoom = Math.max(1, Math.min(4, value));
    paper.style.setProperty('--zoom', zoom);
    $('#scale').textContent = zoom * 100 + '%';
    $('#minus').disabled = zoom === 1;
    $('#plus').disabled = zoom === 4;
    paper.scrollTo((paper.scrollWidth - paper.clientWidth) / 2, 0);
  }
  function turn(value) {
    page = Math.max(1, Math.min(total, value));
    image.alt = item.title + '，第 ' + page + ' 页，' + item.pages[page-1];
    image.src = source(page);
    jump.selectedIndex = page - 1;
    $('#page').textContent = number(page) + ' / ' + number(total);
    $('#previous').disabled = page === 1;
    $('#next-page').disabled = page === total;
    resize(1);
    if (page < total) new Image().src = source(page + 1);
  }
  $('#previous').onclick = () => turn(page - 1);
  $('#next-page').onclick = () => turn(page + 1);
  jump.onchange = () => turn(jump.selectedIndex + 1);
  $('#minus').onclick = () => resize(zoom - 0.5);
  $('#plus').onclick = () => resize(zoom + 0.5);
  $('#scale').onclick = () => resize(1);
  viewer.onkeydown = event => {
    if (viewer.classList.contains('film') || event.target === jump || event.altKey || event.ctrlKey || event.metaKey) return;
    const keys = {ArrowRight: page + 1, ArrowLeft: page - 1, Home: 1, End: total};
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      turn(keys[event.key]);
    }
  };
  let start;
  paper.ontouchstart = e => { start = e.touches.length === 1 ? e.touches[0] : null; };
  paper.ontouchend = e => {
    if (zoom !== 1 || !start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) turn(page + (dx < 0 ? 1 : -1));
    start = null;
  };
  turn(1);
}
