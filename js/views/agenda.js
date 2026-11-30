// 日程：按日事件列表 + 快速添加

let onRefreshAgenda = null;
let selectedDate = fmtDate(new Date()); // 当前选中的日期

function initAgenda(refresh) {
  onRefreshAgenda = refresh;
}

function renderAgenda(container) {
  container.innerHTML = '';

  // 日期条：前 7 天 + 选中日 + 后 7 天，默认选中今天
  const strip = document.createElement('div');
  strip.className = 'day-strip card';
  strip.style.padding = '10px';
  const today = fmtDate(new Date());
  const dates = [];
  for (let i = -3; i <= 7; i++) dates.push(shiftDays(today, i));

  if (!dates.includes(selectedDate)) selectedDate = today;
  dates.forEach((d) => {
    const chip = document.createElement('div');
    chip.className = 'day-chip';
    const isToday = d === today;
    if (isToday) chip.classList.add('today-dot');
    if (d === selectedDate) chip.classList.add('active');
    const evCount = getEventsByDate(d).length;
    if (evCount) chip.classList.add('has-events');
    const date = new Date(d.split('-')[0], d.split('-')[1] - 1, d.split('-')[2]);
    chip.innerHTML = `<div class="d-week">${isToday ? '今天' : DAY_NAMES[dayOfWeek(d) - 1]}</div><div class="d-day">${date.getDate()}</div>${evCount ? `<div class="d-count">${evCount}</div>` : ''}`;
    chip.addEventListener('click', () => {
      selectedDate = d;
      renderAgenda(container);
    });
    strip.appendChild(chip);
  });
  container.appendChild(strip);

  // 当日事件
  const card = document.createElement('div');
  card.className = 'card';
  const events = getEventsByDate(selectedDate);
  card.innerHTML = `<h2>${escapeHtml(formatHeader(selectedDate, today))}<span style="font-size:12px;color:var(--text-soft)">${events.length} 项</span></h2>`;

  if (!events.length) {
    card.innerHTML += `<div class="empty-tip">这天还没有日程<br><button class="btn btn-primary" id="agenda-add" style="margin-top:8px">＋ 添加日程</button></div>`;
  } else {
    const list = document.createElement('div');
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
        renderAgenda(container);
        if (onRefreshAgenda) onRefreshAgenda();
      });
      row.querySelector('.del').addEventListener('click', () => {
        removeEvent(e.id);
        renderAgenda(container);
        if (onRefreshAgenda) onRefreshAgenda();
      });
      list.appendChild(row);
    });
    card.appendChild(list);
  }
  container.appendChild(card);

  // 固定底部添加按钮
  const fab = document.createElement('button');
  fab.className = 'btn btn-primary btn-block';
  fab.style.marginTop = '4px';
  fab.textContent = '＋ 添加日程';
  fab.addEventListener('click', () => addEventModal(selectedDate, () => {
    renderAgenda(container);
    if (onRefreshAgenda) onRefreshAgenda();
  }));
  container.appendChild(fab);

  // 复制表格批量导入（日程+倒计时自动生成）
  const bulk = document.createElement('button');
  bulk.className = 'btn btn-ghost btn-block';
  bulk.style.marginTop = '8px';
  bulk.textContent = '📋 粘贴表格批量导入（课程名/日期/时间）';
  bulk.addEventListener('click', () => bulkImportModal(() => {
    renderAgenda(container);
    if (onRefreshAgenda) onRefreshAgenda();
  }));
  container.appendChild(bulk);
}

function formatHeader(dateStr, today) {
  const d = new Date(dateStr.split('-')[0], dateStr.split('-')[1] - 1, dateStr.split('-')[2]);
  let prefix = '';
  if (dateStr === today) prefix = '今天 · ';
  else if (dateStr === shiftDays(today, 1)) prefix = '明天 · ';
  return prefix + `${d.getMonth() + 1}月${d.getDate()}日`;
}

function addEventModal(date, done) {
  openModal({
    title: '添加日程',
    fields: [
      { key: 'title', label: '事项', type: 'text', required: true },
      { key: 'date', label: '日期', type: 'date', value: date },
      { key: 'time', label: '时间（可选）', type: 'time', value: '09:00' },
      { key: 'durationMin', label: '时长（分钟，可选）', type: 'number', value: 60, min: 1 },
      { key: 'note', label: '备注（可选）', type: 'textarea', value: '' }
    ],
    submitText: '添加',
    onSubmit: (data) => {
      if (!data.title) {
        alert('请填写事项');
        return;
      }
      addEvent({
        title: data.title.trim(),
        date: data.date || date,
        time: data.time || '09:00',
        durationMin: data.durationMin ? Number(data.durationMin) : null,
        note: data.note?.trim() || null
      });
      toast('日程已添加');
      done && done();
    }
  });
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function bulkImportModal(done) {
  openModal({
    title: '批量导入日程',
    fields: [
      { key: 'text', label: '粘贴内容：每行 "课程名 日期 时间"，制表符或空格分隔', type: 'textarea', value: '' }
    ],
    submitText: '导入',
    onSubmit: (data) => {
      const lines = String(data.text || '').split(/\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) { alert('请粘贴内容'); return; }
      let ok = 0;
      lines.forEach((line) => {
        const parts = line.split(/[\t\s,，]+/).filter(Boolean);
        if (parts.length < 2) return;
        // 尝试识别日期（YYYY-MM-DD 或 MM/DD）
        const m = line.match(/(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/-]\d{1,2})/);
        const date = m ? (m[1].includes('-') && m[1].length === 10 ? m[1] : '') : '';
        if (!date) return;
        const time = /(\d{1,2}:\d{2})/.test(line) ? line.match(/(\d{1,2}:\d{2})/)[1] : '09:00';
        const title = parts.filter((p) => !/\d{4}-\d{1,2}-\d{1,2}/.test(p) && !/\d{1,2}:\d{2}/.test(p) && !/^\d{1,2}[/-]\d{1,2}$/.test(p)).join(' ');
        if (!title) return;
        addEvent({ title, date, time, durationMin: 120, note: '' });
        addCountdown({ title, targetDate: date, note: '考试 ' + time });
        ok++;
      });
      if (!ok) { alert('没有识别到有效行，格式：每行 "课程名 2026-12-05 10:00"'); return; }
      toast('已导入 ' + ok + ' 条');
      done && done();
    }
  });
}