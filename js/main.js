// 启动：Tab 路由

const views = { today: renderToday, schedule: renderSchedule, agenda: renderAgenda, more: renderMore };
const titles = { today: '学期计划', schedule: '课表', agenda: '日程', more: '更多' };

function refreshCurrent() {
  const active = document.querySelector('.tab-btn.active');
  if (active) switchView(active.dataset.view);
}

function switchView(name) {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === name);
  });
  document.getElementById('app-title').textContent = titles[name] || '学期计划';
  const container = document.getElementById('view-container');
  views[name]?.(container);
}

// 视图间跳转事件（今日页快捷按钮）
document.addEventListener('switch-view', (e) => {
  const [view, action] = String(e.detail).split(':');
  if (views[view]) switchView(view);
  if (action === 'countdown-add') {
    // 今日页的"＋ 倒计时"：切到更多页并触发添加
    switchView('more');
    const btn = Array.from(document.querySelectorAll('#view-container .btn'))
      .find((b) => b.textContent.includes('添加倒计时'));
    btn?.click();
  }
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

initToday(refreshCurrent);
initSchedule(refreshCurrent);
initAgenda(refreshCurrent);
initCountdown(refreshCurrent);

switchView('today');

// 每分钟刷新一次"下一节课"
setInterval(() => {
  const active = document.querySelector('.tab-btn.active');
  if (active?.dataset.view === 'today') refreshCurrent();
}, 60000);

// 注册 Service Worker（支持处才注册）
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
