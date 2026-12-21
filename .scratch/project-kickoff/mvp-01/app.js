import { loadState, openStorage, recordChange } from './storage.js';

const byId = (id) => document.getElementById(id);
const form = byId('task-form');
const input = byId('task');
const cancel = byId('cancel');
const tasks = byId('tasks');
const storageStatus = byId('storage-status');
const modelStatus = byId('model-status');
const install = byId('install');
const summarize = byId('summarize');
const summary = byId('summary');
const facts = {
  regular: 'งานที่เสร็จ 3 งาน เป้าหมายมีงานเสร็จ 2 จาก 4 งาน รายรับ 2,000 บาท รายจ่าย 340 บาท รอบบิล 1 รายการ นัดหมาย 2 นัด สิ่งที่อยากซื้อเพิ่ม 1 รายการ',
  partial: 'งานที่เสร็จ 1 งาน รายจ่าย 120 บาท ไม่มีข้อมูลเป้าหมาย รายรับ รอบบิล นัดหมาย และสิ่งที่อยากซื้อ',
  empty: 'ไม่มีข้อมูลในสัปดาห์นี้ทุกหมวด',
};

let database;
let editing;
let worker;
let ready = false;
let working = false;

function updateConnection() {
  byId('connection').textContent = navigator.onLine ? 'ออนไลน์' : 'ออฟไลน์';
  install.disabled = !ready || working || !navigator.onLine;
}

function clearEditor() {
  editing = undefined;
  input.value = '';
  cancel.hidden = true;
}

async function renderTasks() {
  const state = await loadState(database);
  tasks.replaceChildren();
  storageStatus.textContent = `${state.pending} การเปลี่ยนแปลงรอซิงก์`;
  for (const task of state.tasks) {
    const item = document.createElement('li');
    const name = document.createTextNode(task.title);
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = 'แก้ไข';
    edit.onclick = () => {
      editing = task.id;
      input.value = task.title;
      cancel.hidden = false;
      input.focus();
    };
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'ลบ';
    remove.onclick = () => change(task, 'delete');
    item.append(name, edit, remove);
    tasks.append(item);
  }
}

async function change(task, action) {
  try {
    await recordChange(database, task, action);
    if (task.id === editing || action !== 'delete') clearEditor();
    await renderTasks();
  } catch (error) {
    storageStatus.textContent = `บันทึกไม่สำเร็จ · ${error.message}`;
  }
}

function setWorking(value) {
  working = value;
  summarize.disabled = !ready || working;
  updateConnection();
}

function startModel(type) {
  setWorking(true);
  summary.textContent = '';
  modelStatus.textContent = type === 'install' ? 'กำลังเตรียมโมเดลบนอุปกรณ์' : 'กำลังสร้างสรุปบนอุปกรณ์';
  worker ??= new Worker(new URL('./build/model.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.status === 'progress') {
      modelStatus.textContent = data.message;
      return;
    }
    setWorking(false);
    if (data.status === 'error') {
      modelStatus.textContent = `โมเดลยังใช้งานไม่ได้ · ${data.message}`;
      if (type === 'summary') summary.textContent = facts[byId('week').value];
      return;
    }
    const seconds = `${(data.elapsed / 1000).toFixed(1)} วินาที`;
    modelStatus.textContent = data.type === 'install' ? `เตรียมโมเดลแล้ว · ${seconds}` : `สร้างสรุปแล้ว · ${seconds}`;
    if (data.type === 'summary') summary.textContent = data.text;
  };
  worker.onerror = (event) => {
    worker.terminate();
    worker = undefined;
    setWorking(false);
    modelStatus.textContent = `โมเดลยังใช้งานไม่ได้ · ${event.message}`;
  };
  worker.postMessage({ type, facts: facts[byId('week').value] });
}

window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();
cancel.onclick = clearEditor;
install.onclick = () => startModel('install');
summarize.onclick = () => startModel('summary');
form.onsubmit = (event) => {
  event.preventDefault();
  const title = input.value.trim();
  if (database && title) change({ id: editing ?? crypto.randomUUID(), title }, editing ? 'update' : 'create');
};

openStorage().then((result) => {
  database = result;
  return renderTasks();
}).catch((error) => {
  storageStatus.textContent = `เปิดข้อมูลไม่ได้ · ${error.message}`;
});

async function prepareOfflineShell() {
  if (!navigator.serviceWorker) throw new Error('ต้องเปิดผ่าน localhost หรือ HTTPS');
  const controlled = new Promise((resolve) => {
    if (navigator.serviceWorker.controller) resolve();
    else navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
  });
  await navigator.serviceWorker.register('./sw.js');
  await controlled;
  ready = true;
  setWorking(false);
  modelStatus.textContent = 'เปิดแอปซ้ำแบบออฟไลน์ได้แล้ว · เตรียมโมเดลก่อนตัดเน็ต';
}

prepareOfflineShell().catch((error) => {
  modelStatus.textContent = `ตั้งค่าออฟไลน์ไม่ได้ · ${error.message}`;
});
