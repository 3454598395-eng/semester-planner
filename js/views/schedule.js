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

  // 开学日期入口（课表页直达设置）
  const semRow = document.createElement('div');
  semRow.className = 'setting-row card';
  semRow.style.marginBottom = '14px';
  semRow.style.padding = '12px 16px';
  semRow.innerHTML = `
    <div>
      <div class="s-label">开学日期 ${settings.firstDayOfSemester ? `<span class="sem-badge">第 ${weekNumberOf(fmtDate(new Date()), settings.firstDayOfSemester)} 周</span>` : '<span class="sem-badge sem-badge-empty">未设置</span>'}</div>
      <div class="s-value">${settings.firstDayOfSemester ? `当前查看：${settings.firstDayOfSemester} 起算` : '设置后可计算周次、过滤周次课'}</div>
    </div>
    <button class="btn btn-ghost" id="set-sem">⚙ 设置</button>`;
  semRow.querySelector('#set-sem').addEventListener('click', () => editSettingsModal(() => {
    renderSchedule(container);
    if (onRefreshSchedule) onRefreshSchedule();
  }));
  container.appendChild(semRow);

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
    if (slot.section && slot.section !== lastSection) {
      // 上午/下午/晚上分段行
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

  // 课程列表（当前周有课的）——支持多选批量删除
  const listCard = document.createElement('div');
  listCard.className = 'card';
  const currentWeekCourses = getCourses()
    .filter((c) => c.day && courseOnDate(c, fmtDate(new Date()), settings.firstDayOfSemester))
    .sort((a, b) => a.day - b.day || a.startSlot - b.startSlot);
  const selectedIds = new Set();

  const refreshBatchBtn = () => {
    const btn = listCard.querySelector('#batch-del');
    if (btn) {
      btn.style.display = selectedIds.size ? 'flex' : 'none';
      btn.textContent = `批量删除 (${selectedIds.size})`;
    }
  };

  listCard.innerHTML = `<h2>课程列表 <span style="font-size:12px;color:var(--text-soft)">${currentWeekCourses.length} 门</span></h2>`;
  if (!currentWeekCourses.length) {
    listCard.innerHTML += `<div class="empty-tip">点击课表格子添加课程</div>`;
  } else {
    currentWeekCourses.forEach((c) => {
      const row = document.createElement('div');
      row.className = `today-course${selectedIds.has(c.id) ? ' selected' : ''}`;
      const weeksText = c.weeks && c.weeks.length ? `第${c.weeks.join(',')}周` : '全周';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selectedIds.has(c.id);
      cb.addEventListener('change', () => {
        if (cb.checked) selectedIds.add(c.id); else selectedIds.delete(c.id);
        row.classList.toggle('selected', cb.checked);
        refreshBatchBtn();
      });
      row.appendChild(cb);
      const slotWrap = document.createElement('div');
      slotWrap.className = 'slot';
      slotWrap.innerHTML = `<b>${DAY_NAMES[c.day - 1]}</b>第${c.startSlot}-${c.endSlot}节`;
      row.appendChild(slotWrap);
      const info = document.createElement('div');
      info.className = 'info';
      info.innerHTML = `<div class="name">${escapeHtml(c.name)}</div><div class="loc">${slotRange(c.startSlot, c.endSlot)} · ${weeksText}${c.location ? ' · ' + escapeHtml(c.location) : ''}</div>`;
      row.appendChild(info);
      const btn = document.createElement('button');
      btn.className = 'del';
      btn.innerHTML = icon('trash');
      btn.addEventListener('click', () => {
        if (confirm(`删除课程「${c.name}」？`)) {
          removeCourse(c.id);
          selectedIds.delete(c.id);
          renderSchedule(container);
          if (onRefreshSchedule) onRefreshSchedule();
        }
      });
      row.appendChild(btn);
      listCard.appendChild(row);
    });
    // 批量删除按钮
    const batch = document.createElement('button');
    batch.id = 'batch-del';
    batch.className = 'btn btn-danger btn-block';
    batch.style.marginTop = '10px';
    batch.style.display = 'none';
    batch.addEventListener('click', () => {
      if (!selectedIds.size) return;
      const names = currentWeekCourses.filter((c) => selectedIds.has(c.id)).map((c) => c.name);
      if (confirm(`删除 ${selectedIds.size} 门课程？\n${names.slice(0, 5).join('、')}${names.length > 5 ? '…' : ''}`)) {
          selectedIds.forEach((id) => removeCourse(id));
          selectedIds.clear();
          renderSchedule(container);
          if (onRefreshSchedule) onRefreshSchedule();
        }
    });
    listCard.appendChild(batch);
    requestAnimationFrame(refreshBatchBtn);
  }
  container.appendChild(listCard);

  // 粘贴导入课表（复制表格：课程名/周次/时间/地点）
  const bulk = document.createElement('button');
  bulk.className = 'btn btn-ghost btn-block';
  bulk.style.marginTop = '8px';
  bulk.textContent = '📋 粘贴课表批量导入';
  bulk.addEventListener('click', () => bulkCourseImportModal(() => {
    renderSchedule(container);
    if (onRefreshSchedule) onRefreshSchedule();
  }));
  container.appendChild(bulk);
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
      { key: 'startSlot', label: '起始节次', type: 'number', value: preset.startSlot, min: 1, max: 10 },
      { key: 'endSlot', label: '结束节次', type: 'number', value: preset.endSlot, min: 1, max: 10 },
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
      { key: 'startSlot', label: '起始节次', type: 'number', value: course.startSlot, min: 1, max: 10 },
      { key: 'endSlot', label: '结束节次', type: 'number', value: course.endSlot, min: 1, max: 10 },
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

/**
 * 批量导入课表：粘贴序号 课程名 周次 时间 地点（制表符分隔）
 * 一行多天课程会拆成多条记录；节次映射到 5 节模型（1-2上午/3-4下午/其余晚上）
 */
function bulkCourseImportModal(done) {
  const DAY_MAP = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7 };
  openModal({
    title: '批量导入课表',
    fields: [
      { key: 'text', label: '粘贴表格：序号 课程名 周次 上课时间 上课地点（制表符分隔）', type: 'textarea', value: '' }
    ],
    submitText: '导入',
    onSubmit: (data) => {
      const lines = String(data.text || '').split(/\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) { alert('请粘贴内容'); return; }
      const headerSet = new Set(['序号', '课程名称', '周次', '上课时间', '上课地点']);
      let ok = 0;
      lines.forEach((line) => {
        if (headerSet.has(line) || line.toLowerCase().startsWith('序号')) return;
        const parts = line.split(/\t|\s{2,}|,/).map((p) => p.trim()).filter(Boolean);
        if (parts.length < 4) return;
        const name = parts[1] || parts[0];
        const weekStr = parts[2] || '';
        const timeStr = parts[3] || '';
        const locStr = parts[4] || '';
        if (!timeStr || !/星期/.test(timeStr)) return;

        const weeks = parseCourseWeeks(weekStr);
        const slots = timeStr.split(/[、,，]/).filter(Boolean);
        const locs = locStr.split(/[、,，]/).filter(Boolean);
        slots.forEach((s, i) => {
          const m = s.match(/星期([一二三四五六日])\s*(\d+)\s*[-~～]\s*(\d+)\s*节/);
          if (!m) return;
          const day = DAY_MAP[m[1]];
          const a = Number(m[2]);
          const b = Number(m[3]);
          // 映射到 5 节模型：1-2 上午、3-4 下午、5-6/7-8/10-11 晚上
          const startSlot = a <= 2 ? a : (a <= 4 ? 3 : 5);
          const endSlot = b <= 2 ? b : (b <= 4 ? 4 : 5);
          const loc = locs[i] || locStr.trim();
          addCourse({ name, teacher: '', location: loc, day, startSlot, endSlot, weeks });
          ok++;
        });
      });
      if (!ok) { alert('没有识别到课程，格式：每行 "序号 课程名 周次 时间 地点"'); return; }
      toast('已导入 ' + ok + ' 门课程');
      done && done();
      // 强制刷新当前视图（防止导入后课表不显示）
      if (onRefreshSchedule) onRefreshSchedule();
    }
  });
}

/** 解析周次："1-16 周"→1..16；"第 6、8 周"→[6,8]；多段拼接；未标注→[] */
function parseCourseWeeks(str) {
  const result = [];
  String(str || '').replace(/第|周/g, ' ').split(/[、,，\s]+/).filter(Boolean).forEach((tok) => {
    const m = tok.match(/^(\d+)\s*[-~～]\s*(\d+)$/);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      for (let i = a; i <= b; i++) result.push(i);
    } else if (/^\d+$/.test(tok)) {
      result.push(Number(tok));
    }
  });
  return [...new Set(result)].sort((a, b) => a - b);
}
