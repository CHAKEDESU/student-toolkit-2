'use strict';

// Student Toolkit: 외부 라이브러리 없이 8가지 도구 구현
(() => {
  const $ = id => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`HTML 요소 누락: #${id}`);
    return element;
  };

  // 한 도구의 초기화 오류가 나머지 도구까지 막지 않도록 분리
  function initTool(name, init) {
    try { init(); }
    catch (error) { console.error(`[${name}] 초기화 실패`, error); }
  }

  function show(result, message, error = false) {
    result.classList.toggle('error', error);
    result.textContent = message;
  }

  function showValue(result, value, detail = '') {
    result.classList.remove('error');
    const main = document.createElement('p');
    main.className = 'result-main';
    main.textContent = value;
    const sub = document.createElement('p');
    sub.textContent = detail;
    result.replaceChildren(main, sub);
  }

  // 이름 분리: 빈 줄은 제외하고, 동명이인은 각각 유지
  function namesFrom(text) {
    return text.split(/[\n,]+/).map(name => name.trim()).filter(Boolean);
  }

  // Fisher-Yates: 모든 참가자를 한 번씩 유지하며 무작위 섞기
  function shuffle(names) {
    const list = [...names];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // 1. 글자 수 계산기
  function initCharacters() {
    const input = $('charInput'), exclude = $('excludeSpace');
    const total = $('charTotal'), withSpace = $('charWithSpace');
    const withoutSpace = $('charWithoutSpace'), button = $('charBtn');
    function calculate() {
      const all = Array.from(input.value).length;
      const noSpace = Array.from(input.value.replace(/\s/g, '')).length;
      withSpace.textContent = all;
      withoutSpace.textContent = noSpace;
      total.textContent = exclude.checked ? noSpace : all;
    }
    input.addEventListener('input', calculate);
    exclude.addEventListener('change', calculate);
    button.addEventListener('click', calculate);
    calculate();
  }

  // 2. D-day: 현지 달력 날짜를 UTC 자정으로 변환해 날짜 차이만 계산
  function initDday() {
    const input = $('ddayInput'), result = $('ddayResult'), button = $('ddayBtn');
    function calculate() {
      if (!input.value || !input.validity.valid || !Number.isFinite(input.valueAsNumber)) {
        show(result, '올바른 목표 날짜를 선택해 주세요.', true);
        return;
      }
      const today = new Date();
      const midnight = new Date(0);
      midnight.setUTCFullYear(today.getFullYear(), today.getMonth(), today.getDate());
      midnight.setUTCHours(0, 0, 0, 0);
      const days = Math.round((input.valueAsNumber - midnight.getTime()) / 86400000);
      showValue(result, days === 0 ? 'D-Day' : days > 0 ? `D-${days}` : `D+${Math.abs(days)}`,
        days === 0 ? '목표 날짜가 오늘입니다.' : days > 0 ? `${days}일 남았습니다.` : `${Math.abs(days)}일 지났습니다.`);
    }
    button.addEventListener('click', calculate);
    input.addEventListener('change', calculate);
  }

  // 3. 랜덤 순서 정하기
  function initRandom() {
    const input = $('randomInput'), result = $('randomResult'), button = $('randomBtn');
    button.addEventListener('click', () => {
      const names = namesFrom(input.value);
      if (names.length < 2) return show(result, '참여자를 2명 이상 입력해 주세요.', true);
      const list = document.createElement('ol');
      shuffle(names).forEach(name => {
        const li = document.createElement('li');
        li.textContent = name;
        list.append(li);
      });
      result.classList.remove('error');
      result.replaceChildren(list);
    });
  }

  // 4. 팀 구성하기: 팀별 인원 차이는 최대 1명
  function initTeams() {
    const input = $('teamInput'), countInput = $('teamCount');
    const result = $('teamResult'), button = $('teamBtn');
    button.addEventListener('click', () => {
      const names = namesFrom(input.value), count = Number(countInput.value);
      if (!Number.isInteger(count) || count < 2 || count > names.length) {
        return show(result, '참여자 수와 팀 개수를 확인해 주세요. (팀마다 최소 1명)', true);
      }
      const teams = Array.from({length: count}, () => []);
      shuffle(names).forEach((name, i) => teams[i % count].push(name));
      result.classList.remove('error');
      result.replaceChildren();
      teams.forEach((team, i) => {
        const box = document.createElement('div');
        box.className = 'team-result-item';
        const title = document.createElement('strong');
        title.textContent = `${i + 1}팀 (${team.length}명)`;
        const members = document.createElement('p');
        members.textContent = team.join(', ');
        box.append(title, members);
        result.append(box);
      });
    });
  }

  // 5. 발표 시간 계산기: 공백 제외 글자 수 / 분당 글자 수
  function initSpeech() {
    const input = $('speechInput'), result = $('speechResult'), button = $('speechBtn');
    const speeds = [$('speedSlow'), $('speedNormal'), $('speedFast')];
    function calculate() {
      const length = Array.from(input.value.replace(/\s/g, '')).length;
      const speed = Number(speeds.find(radio => radio.checked)?.value);
      if (!length) return show(result, '발표 대본을 입력해 주세요.', true);
      if (!Number.isFinite(speed) || speed <= 0) return show(result, '발표 속도를 선택해 주세요.', true);
      const seconds = Math.ceil(length / speed * 60);
      showValue(result, `${Math.floor(seconds / 60)}분 ${seconds % 60}초`,
        `공백 제외 ${length}자 · 분당 ${speed}자 기준 추정`);
    }
    button.addEventListener('click', calculate);
    speeds.forEach(radio => radio.addEventListener('change', calculate));
    input.addEventListener('input', () => {
      if (input.value.trim()) calculate();
      else show(result, '예상 발표 시간이 표시됩니다.');
    });
  }

  // 6. 스톱워치: 실제 경과 시간으로 측정, 정지 후 재개 가능
  function initStopwatch() {
    const start = $('startBtn'), stop = $('stopBtn'), reset = $('resetBtn');
    const display = $('stopwatchResult'), status = $('stopwatchStatus');
    let timer = null, startedAt = 0, elapsed = 0;
    function draw() {
      const ms = elapsed + (timer !== null ? performance.now() - startedAt : 0);
      const seconds = Math.floor(ms / 1000);
      display.textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(n => String(n).padStart(2, '0')).join(':');
    }
    function setRunning(running) {
      start.disabled = running;
      stop.disabled = !running;
    }
    start.addEventListener('click', () => {
      if (timer !== null) return;
      startedAt = performance.now();
      timer = setInterval(draw, 100);
      setRunning(true);
      show(status, '측정 중');
      draw();
    });
    stop.addEventListener('click', () => {
      if (timer === null) return;
      elapsed += performance.now() - startedAt;
      clearInterval(timer); timer = null;
      setRunning(false);
      show(status, '일시 정지');
      draw();
    });
    reset.addEventListener('click', () => {
      clearInterval(timer); timer = null;
      elapsed = 0; startedAt = 0;
      setRunning(false);
      show(status, '측정 대기 중');
      draw();
    });
    setRunning(false); draw();
  }

  // 7. BMI 계산기: kg / m². 성인 참고 지표, 진단용 아님
  function initBMI() {
    const height = $('heightInput'), weight = $('weightInput');
    const result = $('bmiResult'), button = $('bmiBtn');
    button.addEventListener('click', () => {
      const h = height.valueAsNumber, w = weight.valueAsNumber;
      if (!Number.isFinite(h) || !Number.isFinite(w) || h < 1 || w < 1) {
        return show(result, '키와 몸무게를 올바른 양수로 입력해 주세요.', true);
      }
      const bmi = w / (h / 100) ** 2;
      if (!Number.isFinite(bmi) || bmi <= 0) return show(result, '입력 범위를 확인해 주세요.', true);
      const category = bmi < 18.5 ? '저체중' : bmi < 23 ? '정상' : bmi < 25 ? '비만 전 단계' : bmi < 30 ? '1단계 비만' : bmi < 35 ? '2단계 비만' : '3단계 비만';
      showValue(result, bmi.toFixed(2), `${category} · 국내 성인 기준 참고 지표 (진단 아님)`);
    });
  }

  // 8. 체크리스트: 추가, 체크, 삭제, 완료 수 집계
  function initChecklist() {
    const input = $('checklistInput'), button = $('checklistBtn');
    const items = $('checklistItems'), result = $('checklistResult');
    let nextId = 0;
    function update() {
      const total = items.querySelectorAll('input[type="checkbox"]').length;
      const done = items.querySelectorAll('input[type="checkbox"]:checked').length;
      show(result, `완료: ${done} / ${total}${total > 0 && total === done ? ' · 준비 완료!' : ''}`);
    }
    function add(name) {
      const id = ++nextId;
      const row = document.createElement('div'); row.className = 'checklist-row';
      const label = document.createElement('label'); label.className = 'check-item';
      const check = document.createElement('input'); check.type = 'checkbox'; check.id = `checklistItem${id}`;
      label.htmlFor = check.id;
      const text = document.createElement('span'); text.textContent = name;
      const del = document.createElement('button'); del.type = 'button'; del.id = `checklistDelete${id}`;
      del.className = 'delete-btn'; del.textContent = '삭제'; del.setAttribute('aria-label', `${name} 삭제`);
      del.addEventListener('click', () => { row.remove(); update(); });
      label.append(check, text); row.append(label, del); items.append(row);
    }
    function addFromInput() {
      const name = input.value.trim();
      if (!name) return show(result, '추가할 준비물을 입력해 주세요.', true);
      add(name); input.value = ''; update(); input.focus();
    }
    items.replaceChildren();
    ['노트북', '전공 교재', '필기구'].forEach(add);
    items.addEventListener('change', update);
    button.addEventListener('click', addFromInput);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault(); addFromInput();
      }
    });
    update();
  }

  function init() {
    initTool('글자 수', initCharacters);
    initTool('D-day', initDday);
    initTool('랜덤 순서', initRandom);
    initTool('팀 구성', initTeams);
    initTool('발표 시간', initSpeech);
    initTool('스톱워치', initStopwatch);
    initTool('BMI', initBMI);
    initTool('체크리스트', initChecklist);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
