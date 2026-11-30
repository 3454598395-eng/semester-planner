// 更多：倒计时管理 + 学期设置 + 备份导入导出

let onRefreshMore = null;

function initCountdown(refresh) {
  onRefreshMore = refresh;
}

function renderMore(container) {
  container.innerHTML = '';

  // 倒计时
  const cdCard = document.createElement('div');
  cdCard.className = 'card';
  const countdowns = getCountdowns().map((cd) => ({ ...cd, days: daysUntil(cd.targetDate) })).sort((a, b) => a.days - b.days);
  cdCard.innerHTML = `<h2>倒计时 <span style="font-size:12px;color:var(--text-soft)">${countdowns.length}</span></h2>`;
  if (!countdowns.length) {
    cdCard.innerHTML += `<div class="empty-tip">暂无倒计时</div>`;
  } else {
    countdowns.forEach((cd) => {
      const line = document.createElement('div');
      line.className = `count-line${cd.days < 0 ? ' over' : ''}`;
      line.innerHTML = `
        <div style="flex:1;min-width:0">
          <div class="c-title">${escapeHtml(cd.title)}</div>
          <div class="c-note">${escapeHtml(fmtCountdownDate(cd.targetDate, cd.days))}${cd.note ? ' · ' + escapeHtml(cd.note) : ''}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="c-days">${cd.days < 0 ? '已过期' : (cd.days === 0 ? '今天' : `${cd.days}天`)}</div>
          <button class="del" aria-label="删除" style="border:none;background:none;color:var(--danger);font-size:18px;cursor:pointer">${icon('trash')}</button>
        </div>`;
      line.querySelector('.del').addEventListener('click', () => {
        removeCountdown(cd.id);
        renderMore(container);
        if (onRefreshMore) onRefreshMore();
      });
      cdCard.appendChild(line);
    });
  }
  const addBtn = document.createElement('button');
  addBtn.className = 'btn btn-primary btn-block';
  addBtn.style.marginTop = '10px';
  addBtn.textContent = '＋ 添加倒计时';
  addBtn.addEventListener('click', () => addCountdownModal(() => {
    renderMore(container);
    if (onRefreshMore) onRefreshMore();
  }));
  cdCard.appendChild(addBtn);
  container.appendChild(cdCard);

  // ===== 健身打卡 =====
  const wkCard = document.createElement('div');
  wkCard.className = 'card';
  const today = fmtDate(new Date());
  const workouts = getWorkoutsByDate(today);
  // 本周统计
  const weekStart = mondayOfWeek(today);
  const weekWorkouts = getWorkouts().filter((w) => w.date >= weekStart && w.date <= today);
  const totalSets = weekWorkouts.reduce((s, w) => s + (w.sets || 0), 0);
  wkCard.innerHTML = `<h2>健身打卡 <span style="font-size:12px;color:var(--text-soft)">本周 ${weekWorkouts.length} 次 · ${totalSets} 组</span></h2>`;
  if (!workouts.length) {
    wkCard.innerHTML += `<div class="empty-tip">今天还没打卡</div>`;
  } else {
    workouts.forEach((w) => {
      const row = document.createElement('div');
      row.className = 'event-item';
      row.innerHTML = `
        <div style="width:4px;align-self:stretch;background:var(--primary);border-radius:2px"></div>
        <div class="e-info">
          <div class="e-time">${escapeHtml(w.type)}${w.sets ? ` · ${w.sets} 组` : ''}${w.weightKg ? ` · ${w.weightKg}kg` : ''}${w.durationMin ? ` · ${w.durationMin}分钟` : ''}</div>
          <div class="e-title">${escapeHtml(w.note || '已打卡')}</div>
        </div>
        <button class="del" aria-label="删除">${icon('trash')}</button>`;
      row.querySelector('.del').addEventListener('click', () => {
        removeWorkout(w.id);
        renderMore(container);
        if (onRefreshMore) onRefreshMore();
      });
      wkCard.appendChild(row);
    });
  }
  const wkAdd = document.createElement('button');
  wkAdd.className = 'btn btn-primary btn-block';
  wkAdd.style.marginTop = '10px';
  wkAdd.textContent = '＋ 健身打卡';
  wkAdd.addEventListener('click', () => addWorkoutModal(() => {
    renderMore(container);
    if (onRefreshMore) onRefreshMore();
  }));
  wkCard.appendChild(wkAdd);
  container.appendChild(wkCard);

  // ===== 定时任务 =====
  const rmCard = document.createElement('div');
  rmCard.className = 'card';
  const reminders = getReminders();
  rmCard.innerHTML = `<h2>定时任务 <span style="font-size:12px;color:var(--text-soft)">${reminders.length}</span></h2>`;
  if (!reminders.length) {
    rmCard.innerHTML += `<div class="empty-tip">无定时任务<br><span style="font-size:11px">到点打开 App 即提醒</span></div>`;
  } else {
    reminders.forEach((r) => {
      const line = document.createElement('div');
      line.className = 'count-line';
      line.innerHTML = `
        <div style="flex:1;min-width:0">
          <div class="c-title">${escapeHtml(r.title)}</div>
          <div class="c-note">${escapeHtml(reminderDesc(r))}</div>
        </div>
        <button class="del" aria-label="删除" style="border:none;background:none;color:var(--danger);font-size:18px;cursor:pointer">${icon('trash')}</button>`;
      line.querySelector('.del').addEventListener('click', () => {
        removeReminder(r.id);
        renderMore(container);
        if (onRefreshMore) onRefreshMore();
      });
      rmCard.appendChild(line);
    });
  }
  const rmAdd = document.createElement('button');
  rmAdd.className = 'btn btn-primary btn-block';
  rmAdd.style.marginTop = '10px';
  rmAdd.textContent = '＋ 添加定时任务';
  rmAdd.addEventListener('click', () => addReminderModal(() => {
    renderMore(container);
    if (onRefreshMore) onRefreshMore();
  }));
  rmCard.appendChild(rmAdd);
  container.appendChild(rmCard);

  // 学期设置
  const settings = getSettings();
  const setCard = document.createElement('div');
  setCard.className = 'card';
  setCard.innerHTML = `
    <h2>学期设置</h2>
    <div class="setting-row">
      <span class="s-label">学期名称</span>
      <span class="s-value">${escapeHtml(settings.semesterName || '未设置')}</span>
    </div>
    <div class="setting-row">
      <span class="s-label">开学日期</span>
      <span class="s-value">${escapeHtml(settings.firstDayOfSemester || '未设置（课表不过滤周次）')}</span>
    </div>
    <button class="btn btn-ghost btn-block" style="margin-top:12px" id="edit-settings">编辑设置</button>`;
  setCard.querySelector('#edit-settings').addEventListener('click', () => editSettingsModal(() => {
    renderMore(container);
    if (onRefreshMore) onRefreshMore();
  }));
  container.appendChild(setCard);

  // 备份
  const backupCard = document.createElement('div');
  backupCard.className = 'card';
  backupCard.innerHTML = `
    <h2>数据备份</h2>
    <p style="font-size:12px;color:var(--text-soft);margin:0 0 10px">数据保存在本设备浏览器中，建议定期导出备份。</p>
    <button class="btn btn-ghost btn-block" id="export-data" style="margin-bottom:10px">导出 JSON 备份</button>
    <button class="btn btn-ghost btn-block" id="import-data">导入备份（合并，不覆盖现有数据）</button>
    <input type="file" id="import-file" accept="application/json,.json" style="display:none">`;
  backupCard.querySelector('#export-data').addEventListener('click', () => {
    const blob = new Blob([exportAll()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `semester-planner-backup-${fmtDate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('备份已下载');
  });


  // 粘贴导入：JSON 备份仍可粘贴合并导入
  backupCard.querySelector('#import-data').addEventListener('click', () => {
    openModal({
      title: '导入备份',
      fields: [
        { key: 'json', label: '粘贴 JSON 内容', type: 'textarea', value: '' }
      ],
      submitText: '导入（合并）',
      onSubmit: (data) => {
        try {
          importAll(data.json);
          toast('导入成功');
          renderMore(container);
          if (onRefreshMore) onRefreshMore();
        } catch (err) {
          alert('导入失败：' + err.message);
        }
      }
    });
  });
  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importAll(String(reader.result));
        toast('备份已导入');
        renderMore(container);
        if (onRefreshMore) onRefreshMore();
      } catch (err) {
        alert('导入失败：' + err.message);
      }
    };
    reader.readAsText(file);
    fileInput.value = '';
  });
  container.appendChild(backupCard);
}

function addCountdownModal(done) {
  openModal({
    title: '添加倒计时',
    fields: [
      { key: 'title', label: '事件名称', type: 'text', required: true, placeholder: '如：期末考试' },
      { key: 'targetDate', label: '目标日期', type: 'date', value: fmtDate(new Date()) },
      { key: 'note', label: '备注（可选）', type: 'text', value: '' }
    ],
    submitText: '添加',
    onSubmit: (data) => {
      if (!data.title || !data.targetDate) {
        alert('请填写事件名称和目标日期');
        return;
      }
      addCountdown({
        title: data.title.trim(),
        targetDate: data.targetDate,
        note: data.note?.trim() || null
      });
      toast('倒计时已添加');
      done && done();
    }
  });
}

function editSettingsModal(done) {
  const s = getSettings();
  openModal({
    title: '学期设置',
    fields: [
      { key: 'semesterName', label: '学期名称', type: 'text', value: s.semesterName, placeholder: '如：2025-2026 秋季学期' },
      { key: 'firstDayOfSemester', label: '开学日期（用于周次计算）', type: 'date', value: s.firstDayOfSemester }
    ],
    submitText: '保存',
    onSubmit: (data) => {
      updateSettings({
        semesterName: data.semesterName?.trim() || '',
        firstDayOfSemester: data.firstDayOfSemester || ''
      });
      toast('设置已保存');
      done && done();
    }
  });
}

function addWorkoutModal(done) {
  openModal({
    title: '健身打卡',
    fields: [
      { key: 'type', label: '类型', type: 'select', value: '力量',
        options: [
          { value: '力量', label: '力量' },
          { value: '有氧', label: '有氧' },
          { value: '球类', label: '球类' },
          { value: '拉伸', label: '拉伸' },
          { value: '游泳', label: '游泳' },
          { value: '其他', label: '其他（可改）' }
        ] },
      { key: 'sets', label: '组数', type: 'number', value: null, min: 1, max: 100 },
      { key: 'weightKg', label: '重量(kg)', type: 'number', value: null, min: 0, step: 0.5 },
      { key: 'durationMin', label: '时长(分钟)', type: 'number', value: null, min: 1 },
      { key: 'note', label: '备注（可选）', type: 'text', value: '' }
    ],
    submitText: '打卡',
    onSubmit: (data) => {
      if (data.type === '其他' && !data.note) {
        alert('选了「其他」请在备注写明项目');
        return;
      }
      addWorkout({
        date: fmtDate(new Date()),
        type: data.type,
        sets: data.sets ? Number(data.sets) : null,
        weightKg: data.weightKg ? Number(data.weightKg) : null,
        durationMin: data.durationMin ? Number(data.durationMin) : null,
        note: data.note?.trim() || null
      });
      toast('打卡成功 💪');
      done && done();
    }
  });
}

function addReminderModal(done) {
  openModal({
    title: '添加定时任务',
    fields: [
      { key: 'title', label: '任务名称', type: 'text', required: true, placeholder: '如：背单词' },
      { key: 'mode', label: '提醒方式', type: 'select', value: 'weekly',
        options: [
          { value: 'weekly', label: '每周（选定星期）' },
          { value: 'interval', label: '每 N 天' },
          { value: 'once', label: '单次（指定日期）' }
        ] },
      { key: 'time', label: '提醒时间', type: 'time', value: '21:00' },
      { key: 'startDate', label: '开始日期', type: 'date', value: fmtDate(new Date()) },
      { key: 'weekdays', label: '星期（逗号分隔 1-7，1=周一）', type: 'text', value: '1,3,5', placeholder: '如 1,3,5' },
      { key: 'intervalDays', label: '间隔天数', type: 'number', value: 2, min: 1 }
    ],
    submitText: '添加',
    onSubmit: (data) => {
      if (!data.title || !data.time) {
        alert('请填写任务名称和提醒时间');
        return;
      }
      const mode = data.mode;
      const weekdays = mode === 'weekly' ? String(data.weekdays || '').split(/[,，\s]+/).map(Number).filter((n) => n >= 1 && n <= 7) : [];
      if (mode === 'weekly' && !weekdays.length) {
        alert('每周提醒请填写星期');
        return;
      }
      if (mode === 'interval' && !(Number(data.intervalDays) > 0)) {
        alert('间隔天数需大于 0');
        return;
      }
      addReminder({
        title: data.title.trim(),
        mode,
        time: data.time,
        startDate: data.startDate || fmtDate(new Date()),
        weekdays,
        intervalDays: mode === 'interval' ? Number(data.intervalDays) : null
      });
      toast('定时任务已添加');
      done && done();
    }
  });
}

/** 定时任务的描述文案 */
function reminderDesc(r) {
  const t = r.startDate;
  if (r.mode === 'once') return `${r.time} · 单次 ${t}`;
  if (r.mode === 'weekly') {
    const names = ['一', '二', '三', '四', '五', '六', '日'];
    return `${r.time} · 每周${r.weekdays.map((d) => names[d - 1] || d).join('、')}`;
  }
  if (r.mode === 'interval') return `${r.time} · 自 ${t} 起每 ${r.intervalDays} 天`;
  return '';
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

/** 倒计时日期友好化：12月5日 周五 / 今天 / 明天 / 已过期 */
function fmtCountdownDate(dateStr, days) {
  if (days === 0) return '今天';
  if (days < 0) return '已过期';
  if (days === 1) return '明天';
  const d = parseDate(dateStr);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${DAY_NAMES[dayOfWeek(dateStr) - 1]}`;
}