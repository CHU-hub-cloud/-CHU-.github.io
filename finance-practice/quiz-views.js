(function () {
  "use strict";

  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const characters = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (match) => characters[match]);
  const hasAnswer = (session, id) => Number.isInteger(session.answers[id]);

  function choiceOrder(session, question) {
    return session.orders?.[question.id] ?? Array.from(question.options.keys());
  }

  function optionLabel(order, originalIndex) {
    return letters[order.indexOf(originalIndex)] ?? "";
  }

  function questionSource(question, subjects) {
    const title = subjects[question.subject]?.name;
    return [title, question.section, question.chapter && question.chapter !== question.section ? question.chapter : "", `原題第 ${question.number} 題`]
      .filter(Boolean)
      .map(escape)
      .join(" <span aria-hidden=\"true\">·</span> ");
  }

  function questionNote(question) {
    return question.note ? `<p class="quiz-note">${escape(question.note)}</p>` : "";
  }

  function renderOption(question, selected, checked, index, position) {
    const chosen = selected === index;
    const correct = checked && question.answer === index;
    const incorrect = checked && chosen && !correct;
    const optionStatus = correct ? "正確答案" : incorrect ? "你的答案" : "";
    return `
      <button class="quiz-option${chosen ? " quiz-option-selected" : ""}${correct ? " quiz-option-correct" : ""}${incorrect ? " quiz-option-incorrect" : ""}"
        type="button" data-action="answer" data-value="${index}" aria-pressed="${chosen}"${checked ? ' aria-disabled="true"' : ''}>
        <span class="quiz-option-letter">${letters[position]}</span>
        <span class="quiz-option-text">${escape(question.options[index])}</span>
        ${optionStatus ? `<span class="quiz-option-status">${optionStatus}</span>` : ""}
      </button>`;
  }

  function palette(session, bankById, bookmarks) {
    return session.ids.map((id, index) => {
      const current = session.index === index;
      let state = "pending";
      let label = "未作答";
      if (hasAnswer(session, id)) {
        const correct = session.answers[id] === bankById.get(id).answer;
        state = session.mode === "exam" ? "answered" : correct ? "correct" : "incorrect";
        label = session.mode === "exam" ? "已作答" : correct ? "答對" : "答錯";
      }
      const bookmarked = bookmarks.has(id);
      return `<button type="button" class="quiz-palette-key quiz-key-${state}${bookmarked ? " quiz-key-bookmarked" : ""}" data-action="jump" data-value="${index}" aria-label="第 ${index + 1} 題，${label}${bookmarked ? "，已收藏" : ""}"${current ? ' aria-current="step"' : ""}>${index + 1}</button>`;
    }).join("");
  }

  function quiz({ session, bankById, subjects, bookmarks }) {
    const question = bankById.get(session.ids[session.index]);
    if (!question) {
      return '<section class="quiz-card"><p>這次練習沒有可作答的題目。</p><button type="button" class="btn" data-action="home">回到題庫</button></section>';
    }

    const total = session.ids.length;
    const answered = session.ids.filter((id) => hasAnswer(session, id)).length;
    const isExam = session.mode === "exam";
    const selected = session.answers[question.id];
    const checked = !isExam && hasAnswer(session, question.id);
    const correct = selected === question.answer;
    const bookmarked = bookmarks.has(question.id);
    const order = choiceOrder(session, question);
    const feedback = checked ? `
      <div class="quiz-feedback ${correct ? "quiz-feedback-correct" : "quiz-feedback-incorrect"}" role="status">
        <strong>${correct ? "答對了" : "答錯了"}</strong>
        <span>正確答案是 ${optionLabel(order, question.answer)}。</span>
        ${question.explanation ? `<p>${escape(question.explanation)}</p>` : ""}
      </div>` : "";

    return `
      <section class="quiz-view" aria-label="${isExam ? "模擬測驗" : "即時練習"}">
        <div class="quiz-topline">
          <button type="button" class="quiz-home" data-action="home">回到題庫</button>
          <span class="quiz-topline-title">${escape(session.title)}</span>
          <span class="quiz-mode">${isExam ? "模擬測驗" : "即時練習"}</span>
        </div>
        <div class="quiz-layout">
          <div class="quiz-card">
            <div class="quiz-progress">
              <div class="quiz-progress-label">
                <span>作答進度</span>
                <span><strong>${answered.toLocaleString("zh-TW")}</strong> / ${total.toLocaleString("zh-TW")} 題</span>
              </div>
              <progress value="${answered}" max="${total}" aria-label="作答進度"></progress>
            </div>
            <div class="quiz-question">
              <div class="quiz-question-top">
                <div class="quiz-question-meta">
                  <p class="eyebrow">第 ${session.index + 1} 題</p>
                  <p class="quiz-source">${questionSource(question, subjects)}</p>
                </div>
                <button type="button" class="btn quiz-bookmark${bookmarked ? " quiz-bookmark-active" : ""}" data-action="bookmark" aria-pressed="${bookmarked}">
                  <span class="quiz-bookmark-icon" aria-hidden="true"></span>${bookmarked ? "已收藏" : "收藏"}
                </button>
              </div>
              <h1 id="quiz-title" class="quiz-question-title" tabindex="-1">${escape(question.prompt)}</h1>
              ${questionNote(question)}
              <div class="quiz-options" role="group" aria-labelledby="quiz-title">
                ${order.map((index, position) => renderOption(question, selected, checked, index, position)).join("")}
              </div>
              ${feedback}
            </div>
            <div class="quiz-navigation">
              <button type="button" class="btn" data-action="prev"${session.index === 0 ? " disabled" : ""}>上一題</button>
              ${session.index === total - 1
                ? `<button type="button" class="btn btn-primary" data-action="finish">${isExam ? "交卷" : "查看結果"}</button>`
                : '<button type="button" class="btn btn-primary" data-action="next">下一題</button>'}
            </div>
          </div>
          <aside class="quiz-sidebar">
            <div class="quiz-sidebar-head">
              <h2>題目導覽</h2>
              <p>點選題號跳至指定題目。</p>
            </div>
            <div class="quiz-palette" id="quiz-palette" tabindex="0" aria-label="題號清單">
              ${palette(session, bankById, bookmarks)}
            </div>
            <div class="quiz-legend" aria-label="題號狀態圖例">
              <span><i class="quiz-key-pending" aria-hidden="true"></i>未作答</span>
              ${isExam ? '<span><i class="quiz-key-answered" aria-hidden="true"></i>已作答</span>' : '<span><i class="quiz-key-correct" aria-hidden="true"></i>答對</span><span><i class="quiz-key-incorrect" aria-hidden="true"></i>答錯</span>'}
            </div>
            <button type="button" class="btn quiz-finish" data-action="finish">${isExam ? "交卷" : "結束練習"}</button>
          </aside>
        </div>
      </section>`;
  }

  function renderResultQuestion(question, index, session, subjects) {
    const selected = session.answers[question.id];
    const answered = hasAnswer(session, question.id);
    const correct = selected === question.answer;
    const status = correct ? "correct" : answered ? "incorrect" : "pending";
    const statusLabel = correct ? "答對" : answered ? "答錯" : "未作答";
    const order = choiceOrder(session, question);

    return `
      <details class="result-question">
        <summary>
          <span class="result-question-index">第 ${index + 1} 題</span>
          <span class="result-question-prompt">${escape(question.prompt)}</span>
          <span class="result-question-status result-status-${status}">${statusLabel}</span>
        </summary>
        <div class="result-question-body">
          <p class="quiz-source">${questionSource(question, subjects)}</p>
          ${questionNote(question)}
          <ul class="result-options">
            ${order.map((originalIndex, position) => {
              const correctOption = originalIndex === question.answer;
              const selectedOption = originalIndex === selected;
              return `
                <li class="${correctOption ? "quiz-option-correct" : selectedOption ? "quiz-option-incorrect" : ""}">
                  <span class="quiz-option-letter">${letters[position]}</span>
                  <span class="quiz-option-text">${escape(question.options[originalIndex])}</span>
                  ${correctOption || selectedOption ? `<span class="quiz-option-status">${correctOption ? "正確答案" : "你的答案"}${correctOption && selectedOption ? "・你的答案" : ""}</span>` : ""}
                </li>`;
            }).join("")}
          </ul>
          ${question.explanation ? `<p class="result-explanation"><strong>詳解</strong>${escape(question.explanation)}</p>` : ""}
        </div>
      </details>`;
  }

  function results({ session, bankById, subjects }) {
    const total = session.ids.length;
    const rows = session.ids.map((id, index) => ({ question: bankById.get(id), index }));
    const correct = rows.filter(({ question }) => session.answers[question.id] === question.answer);
    const incorrect = rows.filter(({ question }) => hasAnswer(session, question.id) && session.answers[question.id] !== question.answer);
    const skipped = rows.filter(({ question }) => !hasAnswer(session, question.id));
    const needsReview = [...incorrect, ...skipped].sort((a, b) => a.index - b.index);
    const percent = total ? Math.round(correct.length / total * 100) : 0;
    const renderRows = (items) => items.map(({ question, index }) => renderResultQuestion(question, index, session, subjects)).join("");

    return `
      <section class="result-view" aria-labelledby="result-title">
        <div class="quiz-topline">
          <button type="button" class="quiz-home" data-action="home">回到題庫</button>
          <span class="quiz-topline-title">${escape(session.title)}</span>
        </div>
        <div class="result-hero">
          <div class="result-intro">
            <p class="eyebrow">${session.mode === "exam" ? "模擬測驗" : "即時練習"}</p>
            <h1 id="result-title" tabindex="-1">作答結果</h1>
            <p>${escape(session.title)} · 共 ${total.toLocaleString("zh-TW")} 題</p>
          </div>
          <div class="result-grade">
            <strong>${percent}<small>%</small></strong>
            <span>得分率</span>
          </div>
        </div>
        <div class="result-counts">
          <div><span>答對</span><strong class="result-count-correct">${correct.length.toLocaleString("zh-TW")}</strong></div>
          <div><span>答錯</span><strong class="result-count-incorrect">${incorrect.length.toLocaleString("zh-TW")}</strong></div>
          <div><span>未作答</span><strong>${skipped.length.toLocaleString("zh-TW")}</strong></div>
        </div>
        <div class="result-actions">
          ${incorrect.length ? '<button type="button" class="btn btn-primary" data-action="review">重練答錯的題目</button>' : ""}
          <button type="button" class="btn${incorrect.length ? "" : " btn-primary"}" data-action="restart">再練一次</button>
          <button type="button" class="btn" data-action="home">回到題庫</button>
        </div>
        <section class="result-review" aria-label="逐題檢視">
          <h2>逐題檢視</h2>
          ${needsReview.length ? `<details class="result-group" open><summary>答錯與未作答 <span>${needsReview.length} 題</span></summary><div class="result-group-list">${renderRows(needsReview)}</div></details>` : ""}
          ${correct.length ? `<details class="result-group"><summary>答對的題目 <span>${correct.length} 題</span></summary><div class="result-group-list">${renderRows(correct)}</div></details>` : ""}
        </section>
      </section>`;
  }

  window.QuizViews = { quiz, results };
})();
