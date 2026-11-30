// 节次表：上午 2 节 + 下午 2 节 + 晚上 1 节，共 5 节
const SLOTS = [
  { no: 1, start: '08:00', end: '08:45', section: '上午' },   // 上午 1-4 节
  { no: 2, start: '08:55', end: '09:40', section: '上午' },
  { no: 3, start: '10:00', end: '10:45', section: '上午' },
  { no: 4, start: '10:55', end: '11:40', section: '上午' },
  { no: 5, start: '14:00', end: '14:45', section: '下午' },   // 下午 5-8 节
  { no: 6, start: '14:55', end: '15:40', section: '下午' },
  { no: 7, start: '16:00', end: '16:45', section: '下午' },
  { no: 8, start: '16:55', end: '17:40', section: '下午' },
  { no: 9, start: '19:00', end: '19:45', section: '晚上' }, // 晚上 9-10 节
  { no: 10, start: '19:55', end: '20:40', section: '晚上' }
];

const MAX_SLOT = SLOTS.length;
const DAY_NAMES = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

function slotRange(startSlot, endSlot) {
  const s = SLOTS[startSlot - 1];
  const e = SLOTS[endSlot - 1];
  return s && e ? `${s.start} - ${e.end}` : '';
}

/* ---------- 日期工具 ---------- */

/** 格式化日期为 YYYY-MM-DD（本地时区） */
function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDate(str) {
  // 'YYYY-MM-DD' → 本地 Date（避免 UTC 偏移问题）
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 加/减天数，返回新的 YYYY-MM-DD */
function shiftDays(dateStr, delta) {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() + delta);
  return fmtDate(d);
}

/** 某个日期是本周第几天（周一=1 ... 周日=7） */
function dayOfWeek(dateStr) {
  const d = parseDate(dateStr).getDay(); // 0=周日
  return d === 0 ? 7 : d;
}

/** 今天对应的星期几（1-7） */
function todayDow() {
  return dayOfWeek(fmtDate(new Date()));
}

/** 某日期所在周的周一日期（YYYY-MM-DD） */
function mondayOfWeek(dateStr) {
  const d = parseDate(dateStr);
  const delta = dayOfWeek(dateStr) - 1;
  d.setDate(d.getDate() - delta);
  return fmtDate(d);
}

/** 距目标日期的天数（今天为 0，已过为负） */
function daysUntil(targetDate) {
  const today = parseDate(fmtDate(new Date()));
  const target = parseDate(targetDate);
  const diff = target.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
  return Math.round(diff / 86400000);
}

/** 学期开学后第几周（从开学日期所在周算第 1 周；未设置开学日期返回 null） */
function weekNumberOf(dateStr, firstDayOfSemester) {
  if (!firstDayOfSemester) return null;
  return Math.floor((parseDate(dateStr) - parseDate(firstDayOfSemester)) / 604800000) + 1;
}

/** 判断某课程在指定周次是否上课 */
function courseInWeek(course, weekNum) {
  if (!weekNum) return true; // 未设置开学日期时不过滤
  if (!course.weeks || course.weeks.length === 0) return true; // 未指定周次默认全周
  return course.weeks.includes(weekNum);
}

/** 判断日期是否在某课程周次范围内（用于"今天"的课程） */
function courseOnDate(course, dateStr, firstDayOfSemester) {
  const wn = weekNumberOf(dateStr, firstDayOfSemester);
  // 课程没指定周次 → 全周
  if (!course.weeks || !course.weeks.length) return true;
  // 未设置开学日期 → 无法算周次，不过滤（否则所有带周次的课都消失）
  if (!wn) return true;
  return course.weeks.includes(wn);
}

/** 友好的日期显示：今天/明天/周X */
function friendlyDate(dateStr) {
  const today = fmtDate(new Date());
  if (dateStr === today) return '今天';
  if (dateStr === shiftDays(today, 1)) return '明天';
  if (dateStr === shiftDays(today, -1)) return '昨天';
  const d = parseDate(dateStr);
  return `${DAY_NAMES[dayOfWeek(dateStr) - 1]} ${d.getMonth() + 1}/${d.getDate()}`;
}
