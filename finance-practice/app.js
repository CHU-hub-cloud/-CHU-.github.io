"use strict";

const subjects = {
  market: { name: "金融市場常識", short: "金融市場常識", tag: "共同科目", icon: "▥" },
  professional: { name: "專業必勝考題", short: "專業必勝考題", tag: "人身保險業務員", icon: "▤" },
  ethics: { name: "職業道德", short: "職業道德", tag: "共同科目", icon: "◇" }
};
const bank = window.QUESTION_BANK ?? [];
const bankById = new Map(bank.map(question => [question.id, question]));
const bySubject = Object.fromEntries(Object.keys(subjects).map(key => [key, bank.filter(q => q.subject === key)]));
const pageNames = { home: "練習總覽", quiz: "答題區", wrong: "錯題本", saved: "收藏題目", history: "練習紀錄" };
const settings = { subject: "market", section: "", chapter: "", mode: "practice", count: "10" };
const storageKey = "finance-practice-v1";
const content = document.getElementById("content");
const notice = document.getElementById("notice");
const pageSize = 20;
let listPage = 0;
let storageUnavailable = false;
let data = loadData();

function loadData() {
  const defaults = { unique: {}, wrong: {}, saved: [], history: [], session: null };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const result = { ...defaults, ...saved };
    if (result.session && !result.session.ids.every(id => bankById.has(id))) result.session = null;
    return result;
  } catch {
    return defaults;
  }
}

function saveData() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    storageUnavailable = true;
    document.querySelector(".sidebar-foot").textContent = "瀏覽器無法儲存本次進度";
    notice.textContent = "瀏覽器無法儲存本次進度";
  }
}

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const number = value => value.toLocaleString("zh-TW");
const hasAnswer = (session, id) => Object.hasOwn(session.answers, id);
const answeredCount = session => session.ids.filter(id => hasAnswer(session, id)).length;
const correctCount = session => session.ids.filter(id => session.answers[id] === bankById.get(id).answer).length;
const wrongPool = () => Object.keys(data.wrong).filter(id => bankById.has(id))
  .sort((a, b) => Math.min(data.wrong[b].misses, 3) - Math.min(data.wrong[a].misses, 3));
const selectOptions = (values, current, label) =>
  `<option value="">${label}</option>` + values.map(value =>
    `<option value="${escapeHtml(value)}"${value === current ? " selected" : ""}>${escapeHtml(value)}</option>`).join("");

function questionSelection() {
  const subjectBank = bySubject[settings.subject];
  return subjectBank.filter(q => (!settings.section || q.section === settings.section) &&
    (!settings.chapter || q.chapter === settings.chapter));
}

function actualCount() {
  const available = questionSelection().length;
  return settings.count === "all" ? available : Math.min(available, Number(settings.count));
}

function dashboard() {
  const subjectButtons = Object.entries(subjects).map(([key, subject]) => `
    <button type="button" class="subject" data-action="subject" data-value="${key}" aria-pressed="${settings.subject === key}">
      <span class="subject-symbol" aria-hidden="true">${subject.icon}</span>
      <strong>${subject.name}</strong><small>${number(bySubject[key].length)} 題</small>
    </button>`).join("");
  const subjectBank = bySubject[settings.subject];
  const sections = [...new Set(subjectBank.map(q => q.section).filter(Boolean))];
  const chapters = [...new Set(subjectBank.filter(q => q.section === settings.section).map(q => q.chapter).filter(Boolean))];
  const modes = [["practice", "即時練習"], ["exam", "模擬測驗"]];
  const counts = [["10", "10 題"], ["20", "20 題"], ["50", "50 題"], ["all", "全部"]];
  const buttons = (type, values) => values.map(([value, label]) =>
    `<button type="button" data-action="${type}" data-value="${value}" aria-pressed="${settings[type] === value}">${label}</button>`).join("");
  const unique = Object.keys(data.unique).filter(id => bankById.has(id)).length;
  const progress = bank.length ? Math.round(unique / bank.length * 100) : 0;
  const wrong = wrongPool().length;
  const history = data.history[0];
  const resume = data.session && !data.session.completed;
  const bars = [17, 31, 27, 41, 39, 52, 45, 66, 72, 63, 87, 96];

  return `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-content">
        <p class="eyebrow">金融證照練習</p>
        <h1 id="hero-title">金融刷題室</h1>
        <p>從三份題庫選擇科目，開始練習或模擬測驗。</p>
      </div>
      <div class="hero-art" aria-hidden="true"><div class="chart-ring"></div><div class="chart-bars">
        ${bars.map(height => `<i style="--bar:${height}%"></i>`).join("")}
      </div></div>
    </section>
    <div class="columns">
      <div>
        ${resume ? `<section class="panel notice-panel">
          <div><h2 class="stat-card-title">有一組練習尚未完成</h2>
          <p class="subtext">${escapeHtml(data.session.title)} · 已答 ${answeredCount(data.session)} / ${data.session.ids.length} 題</p></div>
          <button type="button" class="btn" data-action="resume">繼續作答</button>
        </section>` : ""}
        <section class="panel" aria-labelledby="settings-title">
          <div class="section-heading"><div><h2 id="settings-title">開始練習</h2><p class="subtext">選擇科目、題數與練習模式</p></div></div>
          <span class="form-label" id="subject-label">選擇科目</span>
          <div class="subjects" role="group" aria-labelledby="subject-label">${subjectButtons}</div>
          ${sections.length ? `<div class="filter-row">
            <div class="form-group"><label for="section" class="form-label">範圍</label><div class="select-wrap"><select id="section">${selectOptions(sections, settings.section, "全部範圍")}</select></div></div>
            ${chapters.length ? `<div class="form-group"><label for="chapter" class="form-label">章節</label><div class="select-wrap"><select id="chapter">${selectOptions(chapters, settings.chapter, "全部章節")}</select></div></div>` : ""}
          </div>` : ""}
          <div class="form-group">
            <span class="form-label" id="count-label">題數</span><div class="choices" role="group" aria-labelledby="count-label">${buttons("count", counts)}</div>
          </div>
          <div class="form-group">
            <span class="form-label" id="mode-label">模式</span><div class="choices" role="group" aria-labelledby="mode-label">${buttons("mode", modes)}</div>
            <p class="subtext">${settings.mode === "exam" ? "交卷後統一查看成績與答案。" : "作答後立即查看答案及題庫附有的詳解。"}</p>
          </div>
          <div class="form-bottom"><small>${actualCount() ? `將隨機抽出 ${number(actualCount())} 題` : "此範圍無可練習題目"}</small>
          <button type="button" class="btn btn-primary btn-start" data-action="start"${actualCount() ? "" : " disabled"}>${settings.mode === "exam" ? "開始測驗" : "開始練習"}</button></div>
        </section>
      </div>
      <aside class="stats" aria-label="練習進度">
        <section class="panel">
          <h2 class="side-title">練習進度</h2>
          <div class="stat-grid"><div><small>已練習</small><strong>${number(unique)}</strong></div><div><small>題庫總數</small><strong>${number(bank.length)}</strong></div></div>
          <div class="progress-line" role="progressbar" aria-label="題庫完成率" aria-valuenow="${progress}" style="--progress:${progress}%"><i></i></div>
          <p class="subtext">題庫完成率 ${progress}%</p>
        </section>
        <section class="panel"><div class="stat-details"><div><h2 class="stat-card-title">待複習錯題</h2><p class="subtext">${number(wrong)} 題</p></div><a href="#wrong">查看錯題本</a></div></section>
        <section class="panel"><div class="stat-details"><div><h2 class="stat-card-title">最近成績</h2><p class="subtext">${history ? `答對 ${history.correct} / ${history.total} 題` : "尚無紀錄"}</p></div>${history && data.session?.completed ? '<a href="#quiz">查看結果</a>' : '<a href="#history">查看紀錄</a>'}</div></section>
      </aside>
    </div>`;
}

function questionList(page) {
  const wrong = page === "wrong";
  const ids = wrong ? wrongPool() : data.saved.filter(id => bankById.has(id));
  const name = pageNames[page];
  const pageCount = Math.max(1, Math.ceil(ids.length / pageSize));
  listPage = Math.min(listPage, pageCount - 1);
  return `<header class="page-heading"><div><h1>${name}</h1>
    <p class="subtext">${wrong ? "優先重練常錯題。累計連續答對兩次後，該題會從錯題本移除。" : "答題時選擇收藏，即可在這裡重練。"} 共 ${number(ids.length)} 題。</p></div>
    ${ids.length ? `<button type="button" class="btn btn-primary" data-action="study-list">開始重練</button>` : ""}</header>
    ${ids.length ? `<section class="panel list-panel" aria-label="${name}">
      ${ids.slice(listPage * pageSize, (listPage + 1) * pageSize).map(id => {
        const q = bankById.get(id);
        return `<article class="list-row"><div><strong>${escapeHtml(q.prompt)}</strong><p class="subtext">
          ${subjects[q.subject].name}${q.section ? " · " + escapeHtml(q.section) : ""} · 第 ${q.number} 題
          ${wrong ? " · 答錯 " + data.wrong[id].misses + " 次" : ""}
        </p></div><button class="btn" type="button" data-action="study-one" data-value="${escapeHtml(id)}">重練</button></article>`;
      }).join("")}</section>
      ${pageCount > 1 ? `<div class="list-controls"><button class="btn" data-action="list-prev" ${listPage === 0 ? "disabled" : ""}>上一頁</button>
        <span>第 ${listPage + 1} / ${pageCount} 頁</span><button class="btn" data-action="list-next" ${listPage >= pageCount - 1 ? "disabled" : ""}>下一頁</button></div>` : ""}
    ` : `<div class="panel empty-state"><h2 class="side-title">${wrong ? "目前沒有待複習的錯題" : "目前沒有收藏題目"}</h2><a class="btn btn-primary" href="#home">前往練習</a></div>`}`;
}

function historyView() {
  const date = new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium", timeStyle: "short" });
  return `<header class="page-heading"><div><h1>練習紀錄</h1><p class="subtext">查看最近完成的練習與測驗成績。</p></div>
    ${data.history.length ? `<button type="button" class="btn" data-action="clear-history">清除紀錄</button>` : ""}</header>
    ${data.history.length ? `<section class="panel list-panel" aria-label="最近練習">
      ${data.history.map(record => `<article class="list-row"><div><strong>${escapeHtml(record.title)}</strong>
        <p class="subtext">${date.format(record.date)} · ${record.mode === "exam" ? "模擬測驗" : "即時練習"} · 已答 ${record.answered} 題</p>
        </div><div class="history-score">答對 ${record.correct} / ${record.total} 題</div></article>`).join("")}</section>`
      : `<div class="panel empty-state"><h2 class="side-title">尚無已完成的練習</h2><a class="btn btn-primary" href="#home">前往練習</a></div>`}`;
}

function currentPage() {
  const hash = window.location.hash.slice(1);
  if (hash === "quiz" && !data.session) return "home";
  return Object.hasOwn(pageNames, hash) ? hash : "home";
}

function render(focus) {
  const page = currentPage();
  document.getElementById("page-label").textContent = pageNames[page];
  document.getElementById("header-count").textContent = `已匯入 ${number(bank.length)} 題`;
  document.getElementById("wrong-nav-count").textContent = wrongPool().length || "";
  for (const link of document.querySelectorAll("[data-page]")) {
    if (link.dataset.page === (page === "quiz" ? "home" : page)) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (!bank.length) {
    content.innerHTML = '<div class="panel empty-state"><h1>題庫載入失敗</h1><p class="subtext">請重新整理網頁。</p></div>';
  } else if (page === "quiz") {
    const session = data.session;
    const view = session.completed ? "results" : "quiz";
    content.innerHTML = window.QuizViews[view]({
      session, bankById, subjects, wrongIds: new Set(wrongPool()), bookmarks: new Set(data.saved)
    });
  } else if (page === "home") {
    content.innerHTML = dashboard();
  } else if (page === "history") {
    content.innerHTML = historyView();
  } else {
    content.innerHTML = questionList(page);
  }
  if (storageUnavailable) document.querySelector(".sidebar-foot").textContent = "瀏覽器無法儲存本次進度";
  if (focus) (document.querySelector(focus) ?? content).focus({ preventScroll: true });
}

function goTo(page) {
  if (location.hash === "#" + page) {
    window.scrollTo(0, 0);
    render("#quiz-title, #result-title");
  } else {
    location.hash = page;
  }
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function begin(ids, mode, title) {
  if (!ids.length) return;
  if (data.session && !data.session.completed && !confirm("開始新的練習會取代目前未完成的作答。要繼續嗎？")) return;
  data.session = { ids, mode, title, index: 0, answers: {}, revealed: {}, completed: false, startedAt: Date.now() };
  saveData();
  goTo("quiz");
}

function trackAnswer(id, answer) {
  data.unique[id] = true;
  if (bankById.get(id).answer !== answer) {
    data.wrong[id] = { misses: (data.wrong[id]?.misses ?? 0) + 1, streak: 0 };
  } else if (data.wrong[id]) {
    data.wrong[id].streak += 1;
    if (data.wrong[id].streak >= 2) delete data.wrong[id];
  }
}

function chooseAnswer(session, id, answer) {
  if (session.completed || !Number.isInteger(answer) || !bankById.get(id).options[answer]) return;
  if (session.mode === "practice") {
    if (hasAnswer(session, id)) return;
    session.revealed[id] = true;
    trackAnswer(id, answer);
  }
  session.answers[id] = answer;
  saveData();
  render(session.mode === "exam" ? `[data-action="answer"][data-value="${answer}"]` : '[data-action="next"]:not(:disabled), [data-action="finish"]');
  if (session.mode === "practice") {
    const q = bankById.get(id);
    notice.textContent = answer === q.answer ? "答對了" : `答錯了。正確答案是 ${q.options[q.answer]}`;
  }
}

function finish(session) {
  if (session.completed) return;
  const answered = answeredCount(session);
  const remaining = session.ids.length - answered;
  if (remaining && !confirm(`還有 ${remaining} 題未作答。未作答題目會計為失分，確定交卷？`)) return;
  if (session.mode === "exam") {
    for (const id of session.ids.filter(id => hasAnswer(session, id))) trackAnswer(id, session.answers[id]);
  }
  session.completed = true;
  data.history.unshift({
    title: session.title, mode: session.mode, date: Date.now(),
    total: session.ids.length, answered, correct: correctCount(session)
  });
  data.history = data.history.slice(0, 50);
  saveData();
  window.scrollTo(0, 0);
  render("#result-title");
}

function jump(session, index) {
  if (!Number.isInteger(index) || index < 0 || index >= session.ids.length || session.completed) return;
  const scrollPosition = document.getElementById("quiz-palette")?.scrollTop || 0;
  session.index = index;
  saveData();
  render("#quiz-title");
  const palette = document.getElementById("quiz-palette");
  if (palette) palette.scrollTop = scrollPosition;
  if (window.scrollY > content.offsetTop) window.scrollTo(0, content.offsetTop);
}

content.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const { action, value } = button.dataset;
  const session = data.session;
  const id = session?.ids[session.index];
  switch (action) {
    case "subject":
      settings.subject = value;
      settings.section = "";
      settings.chapter = "";
      render(`[data-action="subject"][data-value="${value}"]`);
      break;
    case "mode":
    case "count":
      settings[action] = value;
      render(`[data-action="${action}"][data-value="${value}"]`);
      break;
    case "start": {
      const title = [subjects[settings.subject].name, settings.section, settings.chapter].filter(Boolean).join(" · ");
      begin(shuffle(questionSelection()).slice(0, actualCount()).map(q => q.id), settings.mode, title);
      break;
    }
    case "study-list":
      if (currentPage() === "wrong") begin(wrongPool(), "practice", "錯題重練");
      else begin(shuffle(data.saved.filter(id => bankById.has(id))), "practice", "收藏題目重練");
      break;
    case "study-one":
      begin([value], "practice", currentPage() === "wrong" ? "錯題重練" : "收藏題目重練");
      break;
    case "list-prev":
    case "list-next":
      listPage += action === "list-prev" ? -1 : 1;
      window.scrollTo(0, 0);
      render("#content");
      break;
    case "resume":
      goTo("quiz");
      break;
    case "home":
      goTo("home");
      break;
    case "answer":
      chooseAnswer(session, id, Number(value));
      break;
    case "prev":
      jump(session, session.index - 1);
      break;
    case "next":
      if (session.index === session.ids.length - 1) finish(session);
      else jump(session, session.index + 1);
      break;
    case "jump":
      jump(session, Number(value));
      break;
    case "bookmark":
      if (data.saved.includes(id)) data.saved = data.saved.filter(saved => saved !== id);
      else data.saved.unshift(id);
      saveData();
      render('[data-action="bookmark"]');
      break;
    case "finish":
      finish(session);
      break;
    case "review":
      begin(session.ids.filter(qid => hasAnswer(session, qid) && session.answers[qid] !== bankById.get(qid).answer), "practice", "本次錯題重練");
      break;
    case "restart":
      begin(shuffle(session.ids), session.mode, session.title);
      break;
    case "clear-history":
      if (confirm("要清除所有已完成的練習成績嗎？")) {
        data.history = [];
        saveData();
        render("#content");
      }
      break;
  }
});

content.addEventListener("change", event => {
  if (event.target.id === "section" || event.target.id === "chapter") {
    if (event.target.id === "section") settings.chapter = "";
    settings[event.target.id] = event.target.value;
    render("#" + event.target.id);
  }
});

window.addEventListener("hashchange", () => {
  listPage = 0;
  window.scrollTo(0, 0);
  render("#quiz-title, #result-title");
});

document.querySelector(".skip-link").addEventListener("click", event => {
  event.preventDefault();
  content.focus();
});

render();
