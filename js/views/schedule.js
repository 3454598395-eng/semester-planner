// 周课表：节次网格 + 课程新增/编辑/删除

let onRefreshSchedule = null;

function initSchedule(refresh) {
  onRefreshSchedule = refresh;
}

/** 解析周次输入："1-8,10,12-14" → [1,2,...,8,10,12,13,14] */
function parseWeeks(str) {
  const result = [];
  String(str || '').split(/[,，\s]+/).filter(Boolean).forEach((token) => {
    const m = token.match(/^(\d+)\s*[-~]\s*(\d+)$/);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      for (let i = a; i <= b; i++) result.push(i);
    } else if (/^\d+$/.test(token)) {
      result.push(Number(token));
    }
  });
  return [...new Set(result)].sort((a, b) => a - b);
}

/** 当前查看的周（以周一为锚） */
let viewWeekMonday = mondayOfWeek(fmtDate(new Date()));

function renderSchedule(container) {
  container.innerHTML = '';
  const settings = getSettings();
  const wn = weekNumberOf(fmtDate(new Date()), settings.firstDayOfSemester);

  // 周导航
  const nav = document.createElement('div');
  nav.className = 'week-nav';
  const anchor = parseDateLocal(viewWeekMonday);
  const anchorWn = weekNumberOf(viewWeekMonday, settings.firstDayOfSemester);
  nav.innerHTML = `
    <button data-nav="-1">‹ 上周</button>
    <span class="w-label">${anchor.getMonth() + 1}/${anchor.getDate()} 起${wn ? ` · 本学期第 ${wn} 周` : ''}</span>
    <button data-nav="1">下周 ›</button>`;
  nav.querySelector('[data-nav="-1"]').addEventListener('click', () => {
    viewWeekMonday = shiftWeek(viewWeekMonday, -1);
    renderSchedule(container);
  });
  nav.querySelector('[data-nav="1"]').addEventListener('click', () => {
    viewWeekMonday = shiftWeek(viewWeekMonday, 1);
    renderSchedule(container);
  });
  container.appendChild(nav);

  // 课表网格
  const grid = document.createElement('div');
  grid.className = 'schedule-grid';
  grid.appendChild(document.createElement('div')); // 左上角空格
  DAY_NAMES.forEach((name, i) => {
    const head = document.createElement('div');
    const isToday = dayOfWeek(fmtDate(new Date())) === i + 1 && viewWeekMonday === mondayOfWeek(fmtDate(new Date()));
    head.className = `sg-day-head${isToday ? ' today' : ''}`;
    head.textContent = name;
    grid.appendChild(head);
  });

  const todayDowNum = dayOfWeek(fmtDate(new Date()));
  const weekNum = weekNumberOf(fmtDate(new Date()), settings.firstDayOfSemester);
  let lastSection = '';

  SLOTS.forEach((slot) => {
    if (slot.section !== lastSection) {
      // 上午/下午分段行（横跨整行）
      const sec = document.createElement('div');
      sec.className = 'sg-section';
      sec.textContent = slot.section;
      grid.appendChild(sec);
      for (let d = 0; d < 7; d++) grid.appendChild(document.createElement('div'));
      lastSection = slot.section;
    }
    const label = document.createElement('div');
    label.className = 'sg-slot-label';
    label.textContent = slot.no;
    grid.appendChild(label);

    for (let day = 1; day <= 7; day++) {
      const cell = document.createElement('div');
      cell.className = 'sg-cell';
      const isTodayCol = day === todayDowNum && weekNum && viewWeekMonday === mondayOfWeek(fmtDate(new Date()));
      if (isTodayCol) cell.classList.add('today');

      const course = getCourses().find(
        (c) => c.day === day && c.startSlot <= slot.no && slot.no <= c.endSlot && courseOnDate(c, fmtDate(new Date()), settings.firstDayOfSemester)
      );
      if (course) {
        cell.classList.add('has-course');
        cell.innerHTML = `
          <div class="c-name">${escapeHtml(course.name)}</div>
          <div class="c-loc">${escapeHtml(course.location || '')}</div>`;
        cell.addEventListener('click', () => editCourseModal(course, () => renderSchedule(container)));
      } else {
        cell.textContent = '+';
        cell.addEventListener('click', () => courseModal({ day, startSlot: slot.no, endSlot: slot.no }, () => renderSchedule(container)));
      }
      grid.appendChild(cell);
    }
  });
  container.appendChild(grid);

  // 课程列表（当前周有课的）
  const listCard = document.createElement('div');
  listCard.className = 'card';
  const currentWeekCourses = getCourses()
    .filter((c) => c.day && courseOnDate(c, fmtDate(new Date()), settings.firstDayOfSemester))
    .sort((a, b) => a.day - b.day || a.startSlot - b.startSlot);
  listCard.innerHTML = `<h2>课程列表 <span style="font-size:12px;color:var(--text-soft)">${currentWeekCourses.length} 门</span></h2>`;
  if (!currentWeekCourses.length) {
    listCard.innerHTML += `<div class="empty-tip">点击课表格子添加课程</div>`;
  } else {
    currentWeekCourses.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'today-course';
      const weeksText = c.weeks && c.weeks.length ? `第${c.weeks.join(',')}周` : '全周';
      row.innerHTML = `
        <div class="slot"><b>${DAY_NAMES[c.day - 1]}</b>第${c.startSlot}-${c.endSlot}节</div>
        <div class="info">
          <div class="name">${escapeHtml(c.name)}</div>
          <div class="loc">${slotRange(c.startSlot, c.endSlot)} · ${weeksText}${c.location ? ' · ' + escapeHtml(c.location) : ''}</div>
        </div>
        <button class="del" aria-label="删除">🗑</button>`;
      row.querySelector('.del').addEventListener('click', () => {
        if (confirm(`删除课程「${c.name}」？`)) {
          removeCourse(c.id);
          renderSchedule(container);
          if (onRefreshSchedule) onRefreshSchedule();
        }
      });
      listCard.appendChild(row);
    });
  }
  container.appendChild(listCard);
}

function shiftWeek(mondayStr, delta) {
  const d = parseDateLocal(mondayStr);
  d.setDate(d.getDate() + delta * 7);
  return fmtDate(d);
}

function parseDateLocal(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function courseModal(preset, done) {
  const dayNames = DAY_NAMES;
  openModal({
    title: '添加课程',
    fields: [
      { key: 'name', label: '课程名称', type: 'text', value: preset.name || '', required: true },
      { key: 'teacher', label: '教师（可选）', type: 'text', value: preset.teacher || '' },
      { key: 'location', label: '教室（可选）', type: 'text', value: preset.location || '' },
      { key: 'day', label: '星期', type: 'select', value: preset.day,
        options: dayNames.map((n, i) => ({ value: i + 1, label: n })) },
      { key: 'startSlot', label: '起始节次', type: 'number', value: preset.startSlot, min: 1, max: 8 },
      { key: 'endSlot', label: '结束节次', type: 'number', value: preset.endSlot, min: 1, max: 8 },
      { key: 'weeks', label: '周次（可选，如 1-8,10-16；留空=全周）', type: 'text', value: preset.weeks || '' }
    ],
    submitText: '保存',
    onSubmit: (data) => {
      if (!data.name || !data.day || data.startSlot > data.endSlot) {
        alert('请检查：课程名称、星期需填写，起始节次不能晚于结束节次');
        return;
      }
      addCourse({
        name: data.name.trim(),
        teacher: data.teacher.trim(),
        location: data.location.trim(),
        day: Number(data.day),
        startSlot: Number(data.startSlot),
        endSlot: Number(data.endSlot),
        weeks: parseWeeks(data.weeks)
      });
      toast('课程已添加');
      done && done();
      if (onRefreshSchedule) onRefreshSchedule();
    }
  });
}

function editCourseModal(course, done) {
  openModal({
    title: '编辑课程',
    fields: [
      { key: 'name', label: '课程名称', type: 'text', value: course.name, required: true },
      { key: 'teacher', label: '教师（可选）', type: 'text', value: course.teacher || '' },
      { key: 'location', label: '教室（可选）', type: 'text', value: course.location || '' },
      { key: 'day', label: '星期', type: 'select', value: course.day,
        options: DAY_NAMES.map((n, i) => ({ value: i + 1, label: n })) },
      { key: 'startSlot', label: '起始节次', type: 'number', value: course.startSlot, min: 1, max: 8 },
      { key: 'endSlot', label: '结束节次', type: 'number', value: course.endSlot, min: 1, max: 8 },
      { key: 'weeks', label: '周次（可选，如 1-8,10-16；留空=全周）', type: 'text', value: (course.weeks || []).join('-') }
    ],
    submitText: '保存',
    onSubmit: (data) => {
      if (!data.name || !data.day || data.startSlot > data.endSlot) {
        alert('请检查：课程名称、星期需填写，起始节次不能晚于结束节次');
        return;
      }
      updateCourse(course.id, {
        name: data.name.trim(),
        teacher: data.teacher.trim(),
        location: data.location.trim(),
        day: Number(data.day),
        startSlot: Number(data.startSlot),
        endSlot: Number(data.endSlot),
        weeks: parseWeeks(data.weeks)
      });
      toast('课程已更新');
      done && done();
      if (onRefreshSchedule) onRefreshSchedule();
    }
  });
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}
