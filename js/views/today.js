// 今日总览：下一节课、今日课程、今日日程、到期倒计时

let onRefreshToday = null; // 视图刷新回调，由 main.js 注入

function initToday(refresh) {
  onRefreshToday = refresh;
}

function renderToday(container) {
  const today = fmtDate(new Date());
  const dow = todayDow();
  const settings = getSettings();

  const courses = getCourses().filter((c) => c.day === dow && courseOnDate(c, today, settings.firstDayOfSemester));
  const events = getEventsByDate(today);
  const countdowns = getCountdowns().map((cd) => ({ ...cd, days: daysUntil(cd.targetDate) }));

  const now = new Date();
  let nextCourse = null;
  for (const c of courses) {
    const s = SLOTS[c.startSlot - 1];
    const [h, m] = s.start.split(':').map(Number);
    const start = new Date(now);
    start.setHours(h, m, 0, 0);
    if (start >= now) { nextCourse = c; break; }
  }

  container.innerHTML = '';

  // 下一节课大卡片
  const hero = document.createElement('div');
  if (nextCourse) {
    hero.className = 'next-class';
    const nowStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    hero.innerHTML = `
      <div>
        <div style="font-size:12px;opacity:.85">${nowStr} · ${DAY_NAMES[dow - 1]}</div>
        <div class="course-name">${escapeHtml(nextCourse.name)}</div>
        <div class="meta">${slotRange(nextCourse.startSlot, nextCourse.endSlot)}${nextCourse.teacher ? ' · ' + escapeHtml(nextCourse.teacher) : ''}</div>
      </div>
      <div style="margin-left:auto;text-align:center">
        <div class="time">${SLOTS[nextCourse.startSlot - 1].start}</div>
        <div style="font-size:11px;opacity:.85">第 ${nextCourse.startSlot}-${nextCourse.endSlot} 节</div>
      </div>`;
  } else {
    hero.className = 'card';
    hero.innerHTML = `<div style="text-align:center;color:var(--text-soft);padding:8px 0">今天没有课，好好安排 🎉</div>`;
  }
  container.appendChild(hero);

  // 今日课程列表
  if (courses.length) {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<h2>今日课程 <span style="font-size:12px;color:var(--text-soft)">${courses.length} 节</span></h2>`;
    const list = document.createElement('div');
    courses.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'today-course';
      row.innerHTML = `
        <div class="slot"><b>${SLOTS[c.startSlot - 1].start}</b>第${c.startSlot}-${c.endSlot}节</div>
        <div class="info">
          <div class="name">${escapeHtml(c.name)}</div>
          <div class="loc">${escapeHtml(c.location || '未定教室')}${c.teacher ? ' · ' + escapeHtml(c.teacher) : ''}</div>
        </div>`;
      list.appendChild(row);
    });
    card.appendChild(list);
    container.appendChild(card);
  }

  // 今日日程
  const eventsCard = document.createElement('div');
  eventsCard.className = 'card';
  eventsCard.innerHTML = `<h2>今日日程 <span style="font-size:12px;color:var(--text-soft)">${events.length} 项</span></h2>`;
  if (!events.length) {
    eventsCard.innerHTML += `<div class="empty-tip">暂无日程安排</div>`;
  } else {
    events.forEach((e) => {
      const row = document.createElement('div');
      row.className = `event-item${e.done ? ' done' : ''}`;
      row.innerHTML = `
        <input type="checkbox" ${e.done ? 'checked' : ''} aria-label="完成">
        <div class="e-info">
          <div class="e-time">${e.time}${e.durationMin ? ` · ${e.durationMin}分钟` : ''}</div>
          <div class="e-title">${escapeHtml(e.title)}</div>
        </div>
        <button class="del" aria-label="删除">${icon('trash')}</button>`;
      row.querySelector('input').addEventListener('change', () => {
        toggleEvent(e.id, row.querySelector('input').checked);
        renderToday(container);
        if (onRefreshToday) onRefreshToday();
      });
      row.querySelector('.del').addEventListener('click', () => {
        removeEvent(e.id);
        renderToday(container);
        if (onRefreshToday) onRefreshToday();
      });
      eventsCard.appendChild(row);
    });
  }
  container.appendChild(eventsCard);

  // 到期倒计时
  const upcoming = countdowns.filter((cd) => cd.days >= 0).sort((a, b) => a.days - b.days);
  if (upcoming.length) {
    const cdCard = document.createElement('div');
    cdCard.className = 'card';
    cdCard.innerHTML = `<h2>倒计时 <span style="font-size:12px;color:var(--text-soft)">${upcoming.length}</span></h2>`;
    upcoming.forEach((cd) => {
      const line = document.createElement('div');
      line.className = 'count-line';
      // 具体到期日期（如 "12月5日 周五"）
      const d = parseDate(cd.targetDate);
      const dateStr = cd.days === 0 ? '今天' : `${d.getMonth() + 1}月${d.getDate()}日 ${DAY_NAMES[dayOfWeek(cd.targetDate) - 1]}`;
      line.innerHTML = `
        <div>
          <div class="c-title">${escapeHtml(cd.title)}</div>
          <div class="c-note">${escapeHtml(dateStr)}${cd.note ? ' · ' + escapeHtml(cd.note) : ''}</div>
        </div>
        <div class="c-days">${cd.days === 0 ? '今天' : `${cd.days} 天`}</div>`;
      cdCard.appendChild(line);
    });
    container.appendChild(cdCard);
  }

  // 快速入口：管理课程 / 日程 / 倒计时
  const more = document.createElement('div');
  more.className = 'card';
  more.style.display = 'flex';
  more.style.gap = '10px';
  more.innerHTML = `
    <button class="btn btn-ghost" style="flex:1" data-quick="schedule">＋ 加课</button>
    <button class="btn btn-ghost" style="flex:1" data-quick="agenda">＋ 加日程</button>
    <button class="btn btn-ghost" style="flex:1" data-quick="more">＋ 倒计时</button>`;
  more.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.quick;
      const event = new CustomEvent('switch-view', { detail: view });
      if (view === 'more') event.detail = 'more:countdown-add';
      document.dispatchEvent(event);
    });
  });
  container.appendChild(more);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}
