// 启动：Tab 路由

const views = { today: renderToday, schedule: renderSchedule, agenda: renderAgenda, more: renderMore };
const titles = { today: '学期计划', schedule: '课表', agenda: '日程', more: '更多' };

function refreshCurrent() {
  const active = document.querySelector('.tab-btn.active');
  if (active) switchView(active.dataset.view);
}

function switchView(name, opts) {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === name);
  });
  document.getElementById('app-title').textContent = titles[name] || '学期计划';
  const container = document.getElementById('view-container');
  views[name]?.(container);
  container.classList.remove('view-fade');
  if (opts?.animate !== false) {
    // 重触发动画
    void container.offsetWidth;
    container.classList.add('view-fade');
  }
}

// 左右滑动手势切换视图（顺序循环）
const VIEW_ORDER = ['today', 'schedule', 'agenda', 'more'];
let touchStartX = 0, touchStartY = 0, touchMoved = false;
document.getElementById('view-container').addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
  touchMoved = false;
}, { passive: true });
document.getElementById('view-container').addEventListener('touchmove', (e) => {
  const dx = e.touches[0].clientX - touchStartX;
  const dy = e.touches[0].clientY - touchStartY;
  if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.5) touchMoved = true;
}, { passive: true });
document.getElementById('view-container').addEventListener('touchend', (e) => {
  if (!touchMoved) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) < 55) return;
  const cur = document.querySelector('.tab-btn.active')?.dataset.view || 'today';
  const idx = VIEW_ORDER.indexOf(cur);
  const next = dx < 0 ? VIEW_ORDER[(idx + 1) % VIEW_ORDER.length] : VIEW_ORDER[(idx + 3) % VIEW_ORDER.length];
  switchView(next);
});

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

// ===== 定时任务触发（App 打开时检查，每 30 秒一次）=====
const firedReminders = new Set(); // 防同一提醒重复触发
function pad(n) { return String(n).padStart(2, '0'); }

function checkReminders() {
  const now = new Date();
  const hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
  const today = fmtDate(now);
  const dow = todayDow();
  getReminders().forEach((r) => {
    if (r.time !== hm) return;
    if (r.mode === 'once') {
      if (r.startDate === today) fire(r);
    } else if (r.mode === 'weekly') {
      if ((r.weekdays || []).includes(dow)) fire(r);
    } else if (r.mode === 'interval' && r.intervalDays > 0) {
      const diff = Math.round((parseDate(today) - parseDate(r.startDate)) / 86400000);
      if (diff >= 0 && diff % r.intervalDays === 0) fire(r);
    }
  });
}

function fire(r) {
  const key = r.id + '|' + fmtDate(new Date());
  if (firedReminders.has(key)) return;
  firedReminders.add(key);
  alert('⏰ ' + r.title);
}

checkReminders();
setInterval(checkReminders, 30000);

// 注册 Service Worker（支持处才注册）
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
