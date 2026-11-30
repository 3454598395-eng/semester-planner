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
          <div class="c-note">${escapeHtml(cd.targetDate)}${cd.note ? ' · ' + escapeHtml(cd.note) : ''}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="c-days">${cd.days < 0 ? '已过期' : (cd.days === 0 ? '今天' : `${cd.days}天`)}</div>
          <button class="del" aria-label="删除" style="border:none;background:none;color:var(--danger);font-size:18px;cursor:pointer">🗑</button>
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
    <button class="btn btn-ghost btn-block" id="import-data">导入备份（恢复数据）</button>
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
  const fileInput = backupCard.querySelector('#import-file');
  backupCard.querySelector('#import-data').addEventListener('click', () => fileInput.click());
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

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}
