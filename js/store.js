// localStorage 数据层：所有集合的读写集中在这里
const STORAGE_KEY = 'semester-planner-data-v1';

// 默认设置
const DEFAULT_SETTINGS = {
  semesterName: '',
  weekStart: 'monday',   // 周一为一周开始
  firstDayOfSemester: '' // 开学日期 YYYY-MM-DD，用于周次计算
};

// 内存缓存，避免反复 JSON.parse
let cache = null;

function load() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cache = raw ? JSON.parse(raw) : null;
  } catch {
    cache = null;
  }
  if (!cache) {
    cache = { courses: [], events: [], countdowns: [], workouts: [], reminders: [] };
  }
  // 迁移兜底：确保集合存在
  cache.courses ||= [];
  cache.events ||= [];
  cache.countdowns ||= [];
  cache.workouts ||= [];
  cache.reminders ||= [];
  cache.settings = Object.assign({}, DEFAULT_SETTINGS, cache.settings || {});
  return cache;
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- 课程 ---------- */
function getCourses() {
  return load().courses;
}

function getCourse(id) {
  return load().courses.find((c) => c.id === id);
}

function addCourse(data) {
  const course = { id: uid(), done: false, weeks: [], ...data };
  load().courses.push(course);
  persist();
  return course;
}

function updateCourse(id, patch) {
  const idx = load().courses.findIndex((c) => c.id === id);
  if (idx < 0) return null;
  load().courses[idx] = { ...load().courses[idx], ...patch };
  persist();
  return load().courses[idx];
}

function removeCourse(id) {
  const data = load();
  data.courses = data.courses.filter((c) => c.id !== id);
  persist();
}

/* ---------- 日程事件 ---------- */
function getEvents() {
  return load().events;
}

function getEventsByDate(date) {
  return load().events.filter((e) => e.date === date).sort((a, b) => a.time.localeCompare(b.time));
}

function addEvent(data) {
  const ev = { id: uid(), done: false, ...data };
  load().events.push(ev);
  persist();
  return ev;
}

function toggleEvent(id, done) {
  const idx = load().events.findIndex((e) => e.id === id);
  if (idx < 0) return;
  load().events[idx].done = done;
  persist();
}

function removeEvent(id) {
  const data = load();
  data.events = data.events.filter((e) => e.id !== id);
  persist();
}

/* ---------- 倒计时 ---------- */
function getCountdowns() {
  return load().countdowns;
}

function addCountdown(data) {
  const cd = { id: uid(), ...data };
  load().countdowns.push(cd);
  persist();
  return cd;
}

function removeCountdown(id) {
  const data = load();
  data.countdowns = data.countdowns.filter((c) => c.id !== id);
  persist();
}

/* ---------- 健身打卡 ---------- */
function getWorkouts() {
  return load().workouts;
}

function getWorkoutsByDate(date) {
  return load().workouts.filter((w) => w.date === date).sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
}

function addWorkout(data) {
  const w = { id: uid(), ...data };
  load().workouts.push(w);
  persist();
  return w;
}

function removeWorkout(id) {
  const data = load();
  data.workouts = data.workouts.filter((w) => w.id !== id);
  persist();
}

/* ---------- 定时任务 ---------- */
function getReminders() {
  return load().reminders;
}

function addReminder(data) {
  const r = { id: uid(), ...data };
  load().reminders.push(r);
  persist();
  return r;
}

function removeReminder(id) {
  const data = load();
  data.reminders = data.reminders.filter((r) => r.id !== id);
  persist();
}

/* ---------- 设置 ---------- */
function getSettings() {
  return load().settings;
}

function updateSettings(patch) {
  load().settings = Object.assign({}, load().settings, patch);
  persist();
  return load().settings;
}

/* ---------- 备份 ---------- */
function exportAll() {
  return JSON.stringify(load(), null, 2);
}

function importAll(jsonText) {
  const data = JSON.parse(jsonText);
  if (!data || !Array.isArray(data.courses) || !Array.isArray(data.events) || !Array.isArray(data.countdowns)) {
    throw new Error('备份文件格式不正确');
  }
  cache = {
    courses: data.courses,
    events: data.events,
    countdowns: data.countdowns,
    settings: Object.assign({}, DEFAULT_SETTINGS, data.settings || {})
  };
  persist();
  return cache;
}
