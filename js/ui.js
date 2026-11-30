// 轻量 UI 辅助：模态弹窗、表单渲染、toast
const modalRoot = document.getElementById('modal-root');

/** 打开底部弹出的表单模态。fields: [{key,label,type,value,options,required}] */
function openModal({ title, fields, submitText = '保存', onSubmit, onClose, extraClass = '' }) {
  modalRoot.innerHTML = '';   // 防多次打开叠加遮罩
  const mask = document.createElement('div');
  mask.className = 'modal-mask';

  const modal = document.createElement('div');
  modal.className = `modal ${extraClass}`;

  modal.innerHTML = `<h3>${title}</h3><form class="modal-form"></form>`;
  const form = modal.querySelector('.modal-form');

  fields.forEach((f) => {
    const row = document.createElement('div');
    row.className = 'form-row';
    const label = document.createElement('label');
    label.textContent = f.label;
    row.appendChild(label);

    let input;
    if (f.type === 'textarea') {
      input = document.createElement('textarea');
      input.rows = 3;
      input.value = f.value || '';
    } else if (f.type === 'select') {
      input = document.createElement('select');
      const ph = document.createElement('option');
      ph.value = '';
      ph.textContent = f.placeholder || '—';
      input.appendChild(ph);
      (f.options || []).forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (String(opt.value) === String(f.value)) o.selected = true;
        input.appendChild(o);
      });
      input.value = f.value || '';
    } else {
      input = document.createElement('input');
      input.type = f.type || 'text';
      input.value = f.value ?? '';
      if (f.min !== undefined) input.min = f.min;
      if (f.max !== undefined) input.max = f.max;
      if (f.step !== undefined) input.step = f.step;
    }
    input.name = f.key;
    input.dataset.field = f.key;
    row.appendChild(input);
    form.appendChild(row);
  });

  const actions = document.createElement('div');
  actions.className = 'form-actions';
  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn-ghost';
  cancelBtn.textContent = '取消';
  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn btn-primary';
  submitBtn.textContent = submitText;
  actions.append(cancelBtn, submitBtn);
  form.appendChild(actions);

  const close = () => {
    modalRoot.innerHTML = '';
    document.removeEventListener('keydown', escListener);
    if (onClose) onClose();
  };
  const escListener = (e) => {
    if (e.key === 'Escape') close();
  };
  mask.addEventListener('click', (e) => {
    if (e.target === mask) close();
  });
  cancelBtn.addEventListener('click', close);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {};
    fields.forEach((f) => {
      const el = form.querySelector(`[data-field="${f.key}"]`);
      let v = el.value;
      if (f.type === 'number') v = v === '' ? null : Number(v);
      if (f.type === 'checkbox') v = el.checked;
      data[f.key] = v;
    });
    close();
    onSubmit(data);
  });

  mask.appendChild(modal);   // 表单放进遮罩内（结构性消除层级问题，任何设备都可靠）
  modalRoot.appendChild(mask);
  document.addEventListener('keydown', escListener);

  // 自动聚焦第一个输入
  const first = form.querySelector('input, textarea, select');
  if (first) setTimeout(() => first.focus(), 50);
}

/** 简单提示条（2 秒后消失） */
function toast(msg) {
  const el = document.createElement('div');
  el.textContent = msg;
  Object.assign(el.style, {
    position: 'fixed',
    left: '50%',
    top: 'calc(env(safe-area-inset-top, 0px) + 70px)',
    transform: 'translateX(-50%)',
    background: 'rgba(28,35,51,.92)',
    color: '#fff',
    padding: '10px 18px',
    borderRadius: '10px',
    fontSize: '14px',
    zIndex: '200',
    transition: 'opacity .3s',
    maxWidth: '80%',
    textAlign: 'center'
  });
  document.body.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 350);
  }, 2000);
}

/** 确认弹窗（简单 confirm 包装） */
function confirmDialog(message, onOk) {
  openModal({
    title: '确认',
    fields: [],
    submitText: '确定',
    onSubmit: () => onOk()
  });
  // 把 message 放到 title 后面
  const h3 = modalRoot.querySelector('.modal h3');
  if (h3) h3.textContent = message;
}
