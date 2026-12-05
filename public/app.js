(() => {
  const PROBLEM_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56];
  const API_BASE = (window.THINKPATH_CONFIG && window.THINKPATH_CONFIG.API_BASE_URL) || '';
  const TURN_URL = `${API_BASE}/api/turn`;

  const WELCOME_SPEECH =
    "\"Every great solution begins with a thought. Explain how you would find 31 on the whiteboard, and I'll guide your reasoning.\"";

  const state = {
    view: 'welcome',
    stateToken: null,
    turn: 0,
    hintsUsed: 0,
    clarifyUsed: false,
    status: 'active',
    inFlight: false,
    voiceEnabled: false,
    tikoState: 'welcoming',
    lastSettledTikoState: 'welcoming',
    walkthrough: null,
    walkthroughIdx: 0,
    attempts: [],
    labActive: false,
    labTool: 'low',
    labLow: null,
    labMid: null,
    labHigh: null,
    labDiscarded: new Set(),
    labHistory: [],
    labSteps: [],
    isRecording: false,
  };

  // Views & Navigation
  const welcomeView = document.getElementById('welcome-view');
  const classroomView = document.getElementById('classroom-view');
  const journeyView = document.getElementById('journey-view');
  const navWelcome = document.getElementById('nav-welcome');
  const navClassroom = document.getElementById('nav-classroom');
  const navStudio = document.getElementById('nav-studio');
  const navJourney = document.getElementById('nav-journey');
  const studioView = document.getElementById('studio-view');
  const studioLangSelect = document.getElementById('studio-lang-select');
  const studioClearBtn = document.getElementById('studio-clear-btn');
  const studioWhiteboard = document.getElementById('studio-whiteboard');
  const studioWbTitle = document.getElementById('studio-wb-title');
  const studioModeBadge = document.getElementById('studio-mode-badge');
  const studioWbArray = document.getElementById('studio-wb-array');
  const studioWbCaption = document.getElementById('studio-wb-caption');
  const studioCodeCard = document.getElementById('studio-code-card');
  const studioCodeContent = document.getElementById('studio-code-content');
  const studioChatLog = document.getElementById('studio-chat-log');
  const studioForm = document.getElementById('studio-form');
  const studioInput = document.getElementById('studio-input');
  const studioSubmitBtn = document.getElementById('studio-submit-btn');
  const studioPlayBtn = document.getElementById('studio-play-btn');
  const studioPauseBtn = document.getElementById('studio-pause-btn');
  const studioPrevBtn = document.getElementById('studio-prev-btn');
  const studioNextBtn = document.getElementById('studio-next-btn');
  const studioReplayBtn = document.getElementById('studio-replay-btn');
  const studioSpeedSelect = document.getElementById('studio-speed-select');
  const studioStepCounter = document.getElementById('studio-step-counter');
  const enterClassroomBtn = document.getElementById('enter-classroom-btn');
  const enterStudioBtn = document.getElementById('enter-studio-btn');
  const previewStudioBtn = document.getElementById('preview-studio-btn');
  const onboardingBanner = document.getElementById('onboarding-banner');
  const onboardingDismissBtn = document.getElementById('onboarding-dismiss-btn');
  const reportStudioBtn = document.getElementById('report-studio-btn');
  const conceptAccordion = document.getElementById('concept-accordion');
  const howItWorksBtn = document.getElementById('how-it-works-btn');
  const headerResetBtn = document.getElementById('header-reset-btn');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const voiceToggleBtn = document.getElementById('voice-toggle-btn');
  const voiceToggleLabel = document.getElementById('voice-toggle-label');
  const aiStatusPill = document.getElementById('ai-status-pill');
  const aiStatusText = document.getElementById('ai-status-text');

  // Classroom Ribbon & Whiteboard
  const stageExplore = document.getElementById('stage-explore');
  const stageRefine = document.getElementById('stage-refine');
  const stageDemonstrate = document.getElementById('stage-demonstrate');
  const turnsValue = document.getElementById('turns-value');
  const hintsValue = document.getElementById('hints-value');
  const clarifyValue = document.getElementById('clarify-value');
  const wbBoardCaption = document.getElementById('wb-board-caption');
  const whiteboardArray = document.getElementById('whiteboard-array');
  const pointerLockedMsg = document.getElementById('pointer-locked-msg');
  const ptrLow = document.getElementById('ptr-low');
  const ptrMid = document.getElementById('ptr-mid');
  const ptrHigh = document.getElementById('ptr-high');
  const walkthroughControlsWrap = document.getElementById('walkthrough-controls-wrap');
  const walkthroughStepDesc = document.getElementById('walkthrough-step-desc');
  const walkthroughStepCounter = document.getElementById('walkthrough-step-counter');
  const wtPrevBtn = document.getElementById('wt-prev-btn');
  const wtNextBtn = document.getElementById('wt-next-btn');
  const wtReplayBtn = document.getElementById('wt-replay-btn');

  // Notebook & Attempts
  const fallbackBanner = document.getElementById('fallback-banner');
  const networkBanner = document.getElementById('network-banner');
  const reasoningForm = document.getElementById('reasoning-form');
  const reasoningInput = document.getElementById('reasoning-input');
  const submitBtn = document.getElementById('submit-btn');
  const showSolutionBtn = document.getElementById('show-solution-btn');
  const attemptsToggleBtn = document.getElementById('attempts-toggle-btn');
  const attemptsCount = document.getElementById('attempts-count');
  const attemptsDrawer = document.getElementById('attempts-drawer');
  const attemptsList = document.getElementById('attempts-list');

  // Report
  const reportCard = document.getElementById('report-card');
  const reportIcon = document.getElementById('report-icon');
  const reportLabel = document.getElementById('report-label');
  const reportSummary = document.getElementById('report-summary');
  const reportMetrics = document.getElementById('report-metrics');
  const reportNextStep = document.getElementById('report-next-step');
  const reportResetBtn = document.getElementById('report-reset-btn');
  const misconceptionMapSection = document.getElementById('misconception-map-section');
  const misconceptionMapGrid = document.getElementById('misconception-map-grid');

  // Dedicated Learning Journey Dashboard
  const journeyInProgress = document.getElementById('journey-in-progress');
  const journeyProgressText = document.getElementById('journey-progress-text');
  const journeyDashboardContent = document.getElementById('journey-dashboard-content');
  const journeyBackBtn = document.getElementById('journey-back-btn');
  const journeyResumeBtn = document.getElementById('journey-resume-btn');
  const journeyResetBtn = document.getElementById('journey-reset-btn');
  const jdIcon = document.getElementById('jd-icon');
  const jdLabel = document.getElementById('jd-label');
  const jdTurns = document.getElementById('jd-turns');
  const jdHints = document.getElementById('jd-hints');
  const jdSummary = document.getElementById('jd-summary');
  const jdComparisonCard = document.getElementById('jd-comparison-card');
  const jdBeforeText = document.getElementById('jd-before-text');
  const jdAfterText = document.getElementById('jd-after-text');
  const jdConceptMap = document.getElementById('jd-concept-map');
  const jdTimeline = document.getElementById('jd-timeline');
  const jdNextStep = document.getElementById('jd-next-step');

  // Visual Thinking Lab & Voice Input
  const labToggleBtn = document.getElementById('lab-toggle-btn');
  const thinkingLabBar = document.getElementById('thinking-lab-bar');
  const labRecordBtn = document.getElementById('lab-record-btn');
  const labUndoBtn = document.getElementById('lab-undo-btn');
  const labResetBtn = document.getElementById('lab-reset-btn');
  const labToNotebookBtn = document.getElementById('lab-to-notebook-btn');
  const labRecordedList = document.getElementById('lab-recorded-list');
  const labGuideText = document.getElementById('lab-guide-text');
  const micBtn = document.getElementById('mic-btn');
  const micStatusNote = document.getElementById('mic-status-note');

  // Tiko
  const tikoFigure = document.getElementById('tiko-figure');
  const tikoStateBadge = document.getElementById('tiko-state-badge');
  const tikoMsgTag = document.getElementById('tiko-msg-tag');
  const tikoSpeechText = document.getElementById('tiko-speech-text');
  const speakBtn = document.getElementById('speak-btn');

  // Modal
  const confirmModal = document.getElementById('confirm-modal');
  const modalCancelBtn = document.getElementById('modal-cancel-btn');
  const modalConfirmBtn = document.getElementById('modal-confirm-btn');

  function setView(targetView) {
    state.view = targetView;
    const isClassroom = targetView === 'classroom';
    const isStudio = targetView === 'studio';
    const isJourney = targetView === 'journey';
    const isWelcome = targetView === 'welcome';

    welcomeView.hidden = !isWelcome;
    classroomView.hidden = !isClassroom;
    studioView.hidden = !isStudio;
    journeyView.hidden = !isJourney;
    headerResetBtn.hidden = !isClassroom;

    navWelcome.classList.toggle('is-active', isWelcome);
    navClassroom.classList.toggle('is-active', isClassroom);
    navStudio.classList.toggle('is-active', isStudio);
    navJourney.classList.toggle('is-active', isJourney);

    if (isJourney || isWelcome || isStudio) {
      stopVoiceInput();
    }
    if (isJourney) {
      journeyProgressText.textContent = `Current progress: Turns ${state.turn}/3 · Hints ${state.hintsUsed}/${state.clarifyUsed ? 1 : 2}. Complete your session in the classroom to unlock your full Learning Journey report.`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setTikoState(nextState, { persistAsSettled = true } = {}) {
    state.tikoState = nextState;
    if (persistAsSettled) {
      state.lastSettledTikoState = nextState;
    }
    const labelMap = {
      welcoming: 'Welcoming',
      listening: 'Listening',
      thinking: 'Thinking',
      speaking: 'Speaking',
      pointing: 'Pointing',
      guiding: 'Guiding',
      encouraging: 'Encouraging',
      celebrating: 'Celebrating',
    };

    tikoFigure.className = `tiko-figure state-${nextState}`;
    tikoStateBadge.textContent = labelMap[nextState] || 'Guiding';
  }

  function speakText(text) {
    if (!('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/^"|"$/g, '');
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.rate = 1.02;
      utterance.pitch = 1.06;
      utterance.onstart = () => setTikoState('speaking', { persistAsSettled: false });
      utterance.onend = () => setTikoState(state.lastSettledTikoState, { persistAsSettled: false });
      utterance.onerror = () => setTikoState(state.lastSettledTikoState, { persistAsSettled: false });
      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech synthesis unavailable or blocked
    }
  }

  function renderWhiteboardArray() {
    whiteboardArray.textContent = '';
    const steps = state.walkthrough;
    const activeStep = Array.isArray(steps) && steps.length > 0 ? steps[state.walkthroughIdx] : null;

    PROBLEM_ARRAY.forEach((val, idx) => {
      const cell = document.createElement('div');
      cell.className = 'wb-cell';

      if (activeStep) {
        if (idx < activeStep.low || idx > activeStep.high) {
          cell.classList.add('wt-eliminated');
        }
        if (idx === activeStep.mid) {
          cell.classList.add(activeStep.found ? 'wt-found' : 'wt-mid');
        }
      } else if (state.labActive && state.status === 'active') {
        cell.classList.add('lab-interactive');
        if (state.labDiscarded.has(idx)) {
          cell.classList.add('lab-discarded');
        }
        cell.addEventListener('click', () => handleLabCellClick(idx));
      }

      const vSpan = document.createElement('span');
      vSpan.className = 'wb-cell-val';
      vSpan.textContent = String(val);

      const iSpan = document.createElement('span');
      iSpan.className = 'wb-cell-idx';
      iSpan.textContent = String(idx);

      cell.append(vSpan, iSpan);

      if (activeStep) {
        const ptrs = [];
        if (idx === activeStep.low) ptrs.push('L');
        if (idx === activeStep.mid) ptrs.push('M');
        if (idx === activeStep.high) ptrs.push('H');
        if (ptrs.length > 0) {
          const pSpan = document.createElement('span');
          pSpan.className = 'wt-ptr';
          pSpan.textContent = ptrs.join('/');
          cell.appendChild(pSpan);
        }
      } else if (state.labActive && state.status === 'active') {
        const ptrs = [];
        if (idx === state.labLow) ptrs.push('L');
        if (idx === state.labMid) ptrs.push('M');
        if (idx === state.labHigh) ptrs.push('H');
        if (ptrs.length > 0) {
          const pSpan = document.createElement('span');
          pSpan.className = 'lab-ptr';
          pSpan.textContent = ptrs.join('/');
          cell.appendChild(pSpan);
        }
      }

      whiteboardArray.appendChild(cell);
    });

    if (activeStep) {
      wbBoardCaption.textContent = `Authorized Solution Replay · ${activeStep.title}`;
      pointerLockedMsg.hidden = true;
      walkthroughControlsWrap.hidden = false;
      ptrLow.textContent = String(activeStep.low);
      ptrMid.textContent = `${activeStep.mid} (val ${activeStep.midValue})`;
      ptrHigh.textContent = String(activeStep.high);
      walkthroughStepDesc.textContent = `${activeStep.comparison} → ${activeStep.boundaryUpdate} (Inspected: ${activeStep.inspectedCount})`;
      walkthroughStepCounter.textContent = `Step ${state.walkthroughIdx + 1} / ${steps.length}`;
      wtPrevBtn.disabled = state.walkthroughIdx === 0;
      wtNextBtn.disabled = state.walkthroughIdx === steps.length - 1;
    } else {
      wbBoardCaption.textContent = 'Sorted Array · Neutral before authorized tutoring feedback';
      pointerLockedMsg.hidden = false;
      walkthroughControlsWrap.hidden = true;
      ptrLow.textContent = '—';
      ptrMid.textContent = '—';
      ptrHigh.textContent = '—';
    }
  }

  function updateStagesAndCounters() {
    turnsValue.textContent = `${state.turn}/3`;
    const maxHints = state.clarifyUsed ? 1 : 2;
    hintsValue.textContent = `${state.hintsUsed}/${maxHints}`;
    clarifyValue.textContent = `${state.clarifyUsed ? 1 : 0}/1`;

    // Update 3-stage ribbon
    stageExplore.className = 'stage-pill';
    stageRefine.className = 'stage-pill';
    stageDemonstrate.className = 'stage-pill';

    if (state.status === 'completed') {
      stageExplore.classList.add('is-done');
      stageRefine.classList.add('is-done');
      stageDemonstrate.classList.add('is-current');
    } else if (state.turn === 0) {
      stageExplore.classList.add('is-current');
    } else {
      stageExplore.classList.add('is-done');
      stageRefine.classList.add('is-current');
    }

    const isCompleted = state.status === 'completed';
    reasoningInput.disabled = isCompleted || state.inFlight;
    submitBtn.disabled = isCompleted || state.inFlight;
    submitBtn.textContent = state.inFlight ? 'Tiko is thinking...' : 'Submit Reasoning';
    showSolutionBtn.disabled = isCompleted || state.inFlight;
  }

  function renderAttempts() {
    attemptsCount.textContent = String(state.attempts.length);
    attemptsList.textContent = '';

    if (state.attempts.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'attempts-empty';
      empty.textContent = 'No attempts submitted yet.';
      attemptsList.appendChild(empty);
      return;
    }

    state.attempts.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'attempt-entry';

      const header = document.createElement('strong');
      header.textContent = `Turn ${item.turn} (${item.tag}): `;

      const studentLine = document.createElement('span');
      studentLine.textContent = item.learnerText;

      const replyLine = document.createElement('div');
      replyLine.textContent = `Tiko: ${item.tutorMessage}`;

      li.append(header, studentLine, replyLine);
      attemptsList.appendChild(li);
    });
  }

  function updateAIStatus({ isFallback, error }) {
    if (error) {
      aiStatusPill.className = 'status-pill status-error';
      aiStatusText.textContent = 'Connection error';
      return;
    }
    if (isFallback) {
      aiStatusPill.className = 'status-pill status-fallback';
      aiStatusText.textContent = 'Fallback mode';
      fallbackBanner.hidden = false;
    } else {
      aiStatusPill.className = 'status-pill status-ai';
      aiStatusText.textContent = 'AI active';
      fallbackBanner.hidden = true;
    }
  }

  function renderConceptMap(data) {
    const concepts = [
      { id: 'bounds', title: 'Initial search boundaries', test: /\b0\b.*\b8\b|low\s*=\s*0/i },
      { id: 'mid', title: 'Midpoint calculation', test: /\bmid\b|\b4\b.*\b23\b|floor/i },
      { id: 'direction', title: 'Comparison & search direction', test: /31\s*>|greater|smaller|right|left/i },
      { id: 'updates', title: 'Boundary updates', test: /low\s*=\s*5|high\s*=\s*5|mid\s*\+\s*1|mid\s*-\s*1/i },
      { id: 'final', title: 'Termination & final index', test: /index\s*(?:is|=)?\s*5|mid\s*=\s*5/i },
      { id: 'count', title: 'Inspected middle elements', test: /\b3\b\s*(?:middle|elements|mids|steps|iterations)/i },
    ];

    const learnerTexts = state.attempts
      .filter((a) => a.tag !== 'Show Solution' && a.learnerText !== '(empty submission)')
      .map((a) => a.learnerText)
      .join(' ');

    misconceptionMapGrid.textContent = '';
    concepts.forEach((c) => {
      let statusLabel = 'Not assessed';
      let statusClass = 'status-unassessed';

      if (data.label === 'Demonstrated Understanding') {
        statusLabel = 'Demonstrated';
        statusClass = 'status-demonstrated';
      } else if (data.label === 'Developing') {
        statusLabel = state.hintsUsed > 0 ? 'Corrected after guidance' : 'Demonstrated';
        statusClass = state.hintsUsed > 0 ? 'status-corrected' : 'status-demonstrated';
      } else {
        if (!learnerTexts.trim()) {
          statusLabel = 'Not assessed';
          statusClass = 'status-unassessed';
        } else if (c.test.test(learnerTexts)) {
          statusLabel = 'Demonstrated';
          statusClass = 'status-demonstrated';
        } else {
          statusLabel = 'Needs practice';
          statusClass = 'status-practice';
        }
      }

      const card = document.createElement('div');
      card.className = 'map-item';
      const title = document.createElement('span');
      title.className = 'map-item-title';
      title.textContent = c.title;
      const badge = document.createElement('span');
      badge.className = `map-status ${statusClass}`;
      badge.textContent = statusLabel;
      card.append(title, badge);
      misconceptionMapGrid.appendChild(card);
    });

    misconceptionMapSection.hidden = false;
    if (jdConceptMap) {
      jdConceptMap.innerHTML = misconceptionMapGrid.innerHTML;
    }
  }

  function renderTransformationTimeline(data) {
    jdTimeline.textContent = '';
    state.attempts.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'transformation-item';
      const roleLabel =
        item.tag === 'Redirect'
          ? 'Redirected (non-conceptual)'
          : item.tag === 'Show Solution'
          ? 'Requested Solution'
          : `Turn ${item.turn} (${item.tag})`;
      const strong = document.createElement('strong');
      strong.textContent = `${roleLabel}: `;
      const learner = document.createElement('span');
      learner.textContent = item.learnerText;
      const guidance = document.createElement('div');
      guidance.textContent = `Tiko: ${item.tutorMessage}`;
      li.append(strong, learner, guidance);
      jdTimeline.appendChild(li);
    });

    const finalLi = document.createElement('li');
    finalLi.className = 'transformation-item';
    const finalStrong = document.createElement('strong');
    finalStrong.textContent = `Final Assessment — ${data.label}: `;
    const finalText = document.createElement('span');
    finalText.textContent = data.summary || '';
    finalLi.append(finalStrong, finalText);
    jdTimeline.appendChild(finalLi);

    // Populate dedicated Learning Journey Dashboard
    journeyInProgress.hidden = true;
    journeyDashboardContent.hidden = false;
    jdLabel.textContent = data.label || 'Completed';
    const iconMap = {
      'Demonstrated Understanding': '★',
      Developing: '↗',
      'Getting Started': '◈',
    };
    jdIcon.textContent = iconMap[data.label] || '✓';
    jdTurns.textContent = `${data.turn}/3`;
    jdHints.textContent = `${data.hintsUsed}/${data.clarifyUsed ? 1 : 2}`;
    jdSummary.textContent = data.summary || '';
    jdNextStep.textContent = data.nextStep || '';

    // Before-and-after comparison ONLY when actual improvement occurred (Developing with >=2 reasoning turns)
    const reasoningAttempts = state.attempts.filter(
      (a) => a.tag !== 'Show Solution' && a.tag !== 'Redirect' && a.learnerText !== '(empty submission)'
    );
    if (data.label === 'Developing' && reasoningAttempts.length >= 2) {
      jdBeforeText.textContent = reasoningAttempts[0].learnerText;
      jdAfterText.textContent = reasoningAttempts[reasoningAttempts.length - 1].learnerText;
      jdComparisonCard.hidden = false;
    } else {
      jdComparisonCard.hidden = true;
    }
  }

  function renderReport(data) {
    reportCard.hidden = false;
    reportLabel.textContent = data.label || 'Completed';
    const iconMap = {
      'Demonstrated Understanding': '★',
      Developing: '↗',
      'Getting Started': '◈',
    };
    reportIcon.textContent = iconMap[data.label] || '✓';
    reportSummary.textContent = data.summary || '';
    if (reportMetrics) {
      reportMetrics.textContent = `Turns used: ${data.turn}/3 · Hints used: ${data.hintsUsed}/${data.clarifyUsed ? 1 : 2}`;
    }
    reportNextStep.textContent = data.nextStep || '';

    if (Array.isArray(data.walkthrough) && data.walkthrough.length > 0) {
      state.walkthrough = data.walkthrough;
      state.walkthroughIdx = 0;
      renderWhiteboardArray();
    }

    renderConceptMap(data);
    renderTransformationTimeline(data);
  }

  function resolveTikoStateForResponse(data) {
    if (data.label === 'Demonstrated Understanding') return 'celebrating';
    if (data.label === 'Developing' || data.label === 'Getting Started') return 'encouraging';
    if (data.messageType === 'hint1' || data.messageType === 'hint2') return 'guiding';
    if (data.messageType === 'clarify' || data.messageType === 'redirect') return 'pointing';
    return 'encouraging';
  }

  async function callTurnApi(payload) {
    networkBanner.hidden = true;
    state.inFlight = true;
    setTikoState('thinking', { persistAsSettled: false });
    updateStagesAndCounters();

    try {
      const res = await fetch(TURN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || `Request failed (${res.status})`);
      }
      return data;
    } finally {
      state.inFlight = false;
      updateStagesAndCounters();
    }
  }

  async function handleTurnSubmit(event) {
    event.preventDefault();
    if (state.inFlight || state.status === 'completed') return;

    const text = reasoningInput.value;
    const displayStudentText = text.trim() ? text : '(empty submission)';

    try {
      const data = await callTurnApi({
        action: 'turn',
        message: text,
        stateToken: state.stateToken || undefined,
      });

      reasoningInput.value = '';
      state.stateToken = data.stateToken;
      state.turn = data.turn;
      state.hintsUsed = data.hintsUsed;
      state.clarifyUsed = Boolean(data.clarifyUsed);
      state.status = data.status;

      const tagMap = {
        hint1: 'Hint 1',
        hint2: 'Hint 2',
        clarify: 'Clarification',
        redirect: 'Redirect',
        summary: 'Complete',
        solution: 'Reference Solution',
      };
      const tag = tagMap[data.messageType] || data.messageType;

      state.attempts.push({
        turn: data.turn,
        tag,
        learnerText: displayStudentText,
        tutorMessage: data.message,
      });

      if (text.trim()) {
        updateAIStatus({ isFallback: Boolean(data.isFallback), error: false });
      }

      tikoMsgTag.hidden = false;
      tikoMsgTag.textContent = tag;
      tikoSpeechText.textContent = data.message;

      if (data.messageType === 'redirect' && /concept card/i.test(data.message) && conceptAccordion) {
        conceptAccordion.open = true;
      }

      const nextTiko = resolveTikoStateForResponse(data);
      setTikoState(nextTiko);

      if (state.voiceEnabled) {
        speakText(data.message);
      }

      updateStagesAndCounters();
      renderAttempts();

      if (data.status === 'completed') {
        stopVoiceInput();
        thinkingLabBar.hidden = true;
        labToggleBtn.disabled = true;
        renderReport(data);
      }
    } catch (err) {
      setTikoState('encouraging');
      updateAIStatus({ error: true });
      networkBanner.textContent = `Could not reach tutor service: ${err.message}`;
      networkBanner.hidden = false;
    }
  }

  async function handleShowSolutionConfirm() {
    confirmModal.hidden = true;
    if (state.inFlight || state.status === 'completed') return;

    try {
      const data = await callTurnApi({
        action: 'show_solution',
        stateToken: state.stateToken || undefined,
      });

      state.stateToken = data.stateToken;
      state.turn = data.turn;
      state.hintsUsed = data.hintsUsed;
      state.clarifyUsed = Boolean(data.clarifyUsed);
      state.status = data.status;

      state.attempts.push({
        turn: data.turn,
        tag: 'Show Solution',
        learnerText: 'Requested reference solution',
        tutorMessage: data.message,
      });

      tikoMsgTag.hidden = false;
      tikoMsgTag.textContent = 'Reference Solution';
      tikoSpeechText.textContent = data.message;
      setTikoState('encouraging');

      if (state.voiceEnabled) {
        speakText(data.message);
      }

      updateStagesAndCounters();
      renderAttempts();
      renderReport(data);
    } catch (err) {
      setTikoState('encouraging');
      updateAIStatus({ error: true });
      networkBanner.textContent = `Could not reach tutor service: ${err.message}`;
      networkBanner.hidden = false;
    }
  }

  async function handleStartNewRun() {
    if (state.inFlight) return;
    stopVoiceInput();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    try {
      const data = await callTurnApi({ action: 'reset' });
      state.stateToken = data.stateToken;
      state.turn = 0;
      state.hintsUsed = 0;
      state.clarifyUsed = false;
      state.status = 'active';
      state.walkthrough = null;
      state.walkthroughIdx = 0;
      state.attempts = [];
      resetLabState();
      labToggleBtn.disabled = false;

      fallbackBanner.hidden = true;
      networkBanner.hidden = true;
      reportCard.hidden = true;
      misconceptionMapSection.hidden = true;
      misconceptionMapGrid.textContent = '';
      journeyInProgress.hidden = false;
      journeyDashboardContent.hidden = true;
      jdConceptMap.textContent = '';
      jdTimeline.textContent = '';
      jdComparisonCard.hidden = true;
      tikoMsgTag.hidden = true;
      tikoSpeechText.textContent = WELCOME_SPEECH;
      aiStatusPill.className = 'status-pill status-neutral';
      aiStatusText.textContent = 'Ready';
      reasoningInput.value = '';

      setTikoState('welcoming');
      renderWhiteboardArray();
      updateStagesAndCounters();
      renderAttempts();
      reasoningInput.focus();
    } catch (err) {
      networkBanner.textContent = `Reset failed: ${err.message}`;
      networkBanner.hidden = false;
    }
  }

  // Event bindings
  navWelcome.addEventListener('click', () => setView('welcome'));
  navClassroom.addEventListener('click', () => setView('classroom'));
  navStudio.addEventListener('click', () => setView('studio'));
  navJourney.addEventListener('click', () => setView('journey'));

  // AI Learning Studio logic + AI Live Whiteboard player
  const STUDIO_URL = `${API_BASE}/api/studio`;
  const studioHistory = [];
  let studioWbData = null;
  let studioWbIdx = 0;
  let studioPlayTimer = null;

  function stopStudioPlayback() {
    if (studioPlayTimer) {
      clearInterval(studioPlayTimer);
      studioPlayTimer = null;
    }
  }

  function renderStudioStep() {
    if (!studioWbData || !Array.isArray(studioWbData.steps) || studioWbData.steps.length === 0) return;
    const step = studioWbData.steps[studioWbIdx];
    studioWhiteboard.hidden = false;
    studioWbTitle.textContent = studioWbData.title || 'AI Live Whiteboard';
    studioStepCounter.textContent = `Step ${studioWbIdx + 1} / ${studioWbData.steps.length}`;
    studioWbCaption.textContent = step.explanation || '';

    studioWbArray.textContent = '';
    const hl = new Set(step.highlightedIndices || []);
    const elim = new Set(step.eliminatedIndices || []);
    const ptrs = step.pointers || {};

    (step.elements || []).forEach((val, idx) => {
      const cell = document.createElement('div');
      cell.className = 'wb-cell';
      if (elim.has(idx)) cell.classList.add('wt-eliminated');
      if (hl.has(idx)) cell.classList.add('wt-mid');

      const v = document.createElement('span');
      v.className = 'wb-cell-val';
      v.textContent = String(val);
      const i = document.createElement('span');
      i.className = 'wb-cell-idx';
      i.textContent = String(idx);
      cell.append(v, i);

      const labels = Object.entries(ptrs)
        .filter(([, pIdx]) => pIdx === idx)
        .map(([name]) => name);
      if (labels.length > 0) {
        const p = document.createElement('span');
        p.className = 'wt-ptr';
        p.textContent = labels.join('/');
        cell.appendChild(p);
      }
      studioWbArray.appendChild(cell);
    });

    studioPrevBtn.disabled = studioWbIdx === 0;
    studioNextBtn.disabled = studioWbIdx === studioWbData.steps.length - 1;
    if (state.voiceEnabled && step.narration) {
      speakText(step.narration);
    }
  }

  studioPlayBtn.addEventListener('click', () => {
    if (!studioWbData || !studioWbData.steps?.length) return;
    stopStudioPlayback();
    const delay = Number(studioSpeedSelect.value) || 1600;
    studioPlayTimer = setInterval(() => {
      if (studioWbIdx < studioWbData.steps.length - 1) {
        studioWbIdx += 1;
        renderStudioStep();
      } else {
        stopStudioPlayback();
      }
    }, delay);
  });
  studioPauseBtn.addEventListener('click', stopStudioPlayback);
  studioPrevBtn.addEventListener('click', () => {
    stopStudioPlayback();
    if (studioWbIdx > 0) {
      studioWbIdx -= 1;
      renderStudioStep();
    }
  });
  studioNextBtn.addEventListener('click', () => {
    stopStudioPlayback();
    if (studioWbData && studioWbIdx < studioWbData.steps.length - 1) {
      studioWbIdx += 1;
      renderStudioStep();
    }
  });
  studioReplayBtn.addEventListener('click', () => {
    stopStudioPlayback();
    if (studioWbData) {
      studioWbIdx = 0;
      renderStudioStep();
    }
  });

  function appendStudioMsg(role, text) {
    const div = document.createElement('div');
    div.className = `studio-msg ${role === 'student' ? 'studio-msg-student' : 'studio-msg-tiko'}`;
    div.textContent = `${role === 'student' ? 'You' : 'Tiko'}: ${text}`;
    studioChatLog.appendChild(div);
    studioChatLog.scrollTop = studioChatLog.scrollHeight;
  }

  studioClearBtn.addEventListener('click', () => {
    stopStudioPlayback();
    studioHistory.length = 0;
    studioWbData = null;
    studioChatLog.textContent = '';
    studioWhiteboard.hidden = true;
    studioCodeCard.hidden = true;
    studioInput.value = '';
  });

  studioForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    stopStudioPlayback();
    const msg = studioInput.value.trim();
    if (!msg) return;
    studioInput.value = '';
    appendStudioMsg('student', msg);
    studioHistory.push({ role: 'student', text: msg });
    studioSubmitBtn.disabled = true;
    studioSubmitBtn.textContent = 'Thinking...';

    try {
      const res = await fetch(STUDIO_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          language: studioLangSelect.value,
          history: studioHistory,
        }),
      });
      const data = await res.json();
      appendStudioMsg('tiko', data.reply);
      studioHistory.push({ role: 'tiko', text: data.reply });
      if (state.voiceEnabled) speakText(data.reply);

      if (data.whiteboard && Array.isArray(data.whiteboard.steps) && data.whiteboard.steps.length > 0) {
        studioWbData = data.whiteboard;
        studioWbIdx = 0;
        studioModeBadge.textContent = data.teachingMode || 'Concept';
        renderStudioStep();
      }

      if (data.codeExample) {
        studioCodeCard.hidden = false;
        studioCodeContent.textContent = data.codeExample;
      }
    } catch (err) {
      appendStudioMsg('tiko', `Connection error: ${err.message}`);
    } finally {
      studioSubmitBtn.disabled = false;
      studioSubmitBtn.textContent = 'Ask Tiko';
    }
  });
  enterClassroomBtn.addEventListener('click', () => setView('classroom'));
  if (enterStudioBtn) enterStudioBtn.addEventListener('click', () => setView('studio'));
  if (previewStudioBtn) previewStudioBtn.addEventListener('click', () => setView('studio'));
  if (reportStudioBtn) reportStudioBtn.addEventListener('click', () => setView('studio'));

  if (onboardingBanner && onboardingDismissBtn) {
    if (!localStorage.getItem('thinkpath_onboarded')) {
      onboardingBanner.hidden = false;
    }
    onboardingDismissBtn.addEventListener('click', () => {
      onboardingBanner.hidden = true;
      localStorage.setItem('thinkpath_onboarded', '1');
    });
  }

  document.querySelectorAll('.prompt-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      studioInput.value = chip.dataset.prompt || '';
      studioForm.requestSubmit();
    });
  });
  howItWorksBtn.addEventListener('click', () => {
    document.getElementById('approach-section').scrollIntoView({ behavior: 'smooth' });
  });

  themeToggleBtn.addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
  });

  voiceToggleBtn.addEventListener('click', () => {
    state.voiceEnabled = !state.voiceEnabled;
    voiceToggleBtn.setAttribute('aria-pressed', String(state.voiceEnabled));
    voiceToggleLabel.textContent = state.voiceEnabled ? 'Voice: On' : 'Voice: Off';
    if (!state.voiceEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  speakBtn.addEventListener('click', () => {
    speakText(tikoSpeechText.textContent);
  });

  reasoningInput.addEventListener('focus', () => {
    if (!state.inFlight && state.status === 'active') {
      setTikoState('listening', { persistAsSettled: false });
    }
  });
  reasoningInput.addEventListener('input', () => {
    if (!state.inFlight && state.status === 'active' && state.tikoState !== 'listening') {
      setTikoState('listening', { persistAsSettled: false });
    }
  });
  reasoningInput.addEventListener('blur', () => {
    if (!state.inFlight && state.status === 'active') {
      setTikoState(state.lastSettledTikoState, { persistAsSettled: false });
    }
  });
  reasoningInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!state.inFlight && state.status === 'active') {
        reasoningForm.requestSubmit();
      }
    }
  });

  attemptsToggleBtn.addEventListener('click', () => {
    const expanded = attemptsToggleBtn.getAttribute('aria-expanded') === 'true';
    attemptsToggleBtn.setAttribute('aria-expanded', String(!expanded));
    attemptsDrawer.hidden = expanded;
  });

  reasoningForm.addEventListener('submit', handleTurnSubmit);
  showSolutionBtn.addEventListener('click', () => {
    if (!state.inFlight && state.status !== 'completed') {
      confirmModal.hidden = false;
      modalCancelBtn.focus();
    }
  });
  modalCancelBtn.addEventListener('click', () => {
    confirmModal.hidden = true;
    showSolutionBtn.focus();
  });
  modalConfirmBtn.addEventListener('click', handleShowSolutionConfirm);

  headerResetBtn.addEventListener('click', handleStartNewRun);
  reportResetBtn.addEventListener('click', handleStartNewRun);
  journeyBackBtn.addEventListener('click', () => setView('classroom'));
  journeyResumeBtn.addEventListener('click', () => setView('classroom'));
  journeyResetBtn.addEventListener('click', async () => {
    await handleStartNewRun();
    setView('classroom');
  });

  wtPrevBtn.addEventListener('click', () => {
    if (state.walkthroughIdx > 0) {
      state.walkthroughIdx -= 1;
      const step = state.walkthrough[state.walkthroughIdx];
      tikoSpeechText.textContent = `${step.title}: ${step.comparison}. ${step.boundaryUpdate}`;
      setTikoState(step.found ? 'celebrating' : 'pointing', { persistAsSettled: false });
      renderWhiteboardArray();
      if (state.voiceEnabled) speakText(tikoSpeechText.textContent);
    }
  });
  wtNextBtn.addEventListener('click', () => {
    if (state.walkthrough && state.walkthroughIdx < state.walkthrough.length - 1) {
      state.walkthroughIdx += 1;
      const step = state.walkthrough[state.walkthroughIdx];
      tikoSpeechText.textContent = `${step.title}: ${step.comparison}. ${step.boundaryUpdate}`;
      setTikoState(step.found ? 'celebrating' : 'pointing', { persistAsSettled: false });
      renderWhiteboardArray();
      if (state.voiceEnabled) speakText(tikoSpeechText.textContent);
    }
  });
  wtReplayBtn.addEventListener('click', () => {
    if (state.walkthrough) {
      state.walkthroughIdx = 0;
      const step = state.walkthrough[0];
      tikoSpeechText.textContent = `${step.title}: ${step.comparison}. ${step.boundaryUpdate}`;
      setTikoState('pointing', { persistAsSettled: false });
      renderWhiteboardArray();
      if (state.voiceEnabled) speakText(tikoSpeechText.textContent);
    }
  });

  // Visual Thinking Lab helpers
  function snapshotLab() {
    state.labHistory.push({
      labLow: state.labLow,
      labMid: state.labMid,
      labHigh: state.labHigh,
      labDiscarded: new Set(state.labDiscarded),
      labSteps: [...state.labSteps],
    });
  }

  function setLabGuide(guideHtmlText, speechText, highlightEl) {
    if (labGuideText) labGuideText.textContent = guideHtmlText;
    document.querySelectorAll('.lab-control-highlight').forEach((el) => {
      el.classList.remove('lab-control-highlight');
    });
    if (highlightEl) {
      highlightEl.classList.add('lab-control-highlight');
    }
    if (speechText && state.status === 'active' && !state.inFlight) {
      tikoMsgTag.hidden = false;
      tikoMsgTag.textContent = 'Guided Lab';
      tikoSpeechText.textContent = speechText;
      setTikoState('pointing', { persistAsSettled: false });
      if (state.voiceEnabled) speakText(speechText);
    }
  }

  function handleLabCellClick(idx) {
    if (state.status !== 'active') return;
    snapshotLab();
    if (state.labTool === 'low') {
      state.labLow = state.labLow === idx ? null : idx;
      setLabGuide(
        'Next: choose Set mid and click the index you want to inspect.',
        `You placed low at index ${idx}. Now select Set mid, or explain why you chose this starting bound.`,
        document.querySelector('[data-tool="mid"]')
      );
    } else if (state.labTool === 'mid') {
      state.labMid = state.labMid === idx ? null : idx;
      setLabGuide(
        'Next: choose Set high, or Mark Discarded after comparing.',
        `You marked mid at index ${idx}. Set high or mark any discarded elements, then click Record Step.`,
        document.querySelector('[data-tool="high"]')
      );
    } else if (state.labTool === 'high') {
      state.labHigh = state.labHigh === idx ? null : idx;
      setLabGuide(
        'Click Record Step to save this iteration, then Add to Notebook.',
        `You placed high at index ${idx}. Click Record Step to log this iteration, and explain your reasoning in the notebook.`,
        labRecordBtn
      );
    } else if (state.labTool === 'discard') {
      if (state.labDiscarded.has(idx)) {
        state.labDiscarded.delete(idx);
      } else {
        state.labDiscarded.add(idx);
      }
      setLabGuide(
        'Click Record Step to save your iteration, then Add to Notebook.',
        `Updated discarded selection at index ${idx}. When ready, click Record Step and explain why in your notebook.`,
        labRecordBtn
      );
    }
    renderWhiteboardArray();
  }

  function renderLabSteps() {
    labRecordedList.textContent = '';
    state.labSteps.forEach((s) => {
      const li = document.createElement('li');
      li.textContent = s;
      labRecordedList.appendChild(li);
    });
  }

  function resetLabState() {
    state.labLow = null;
    state.labMid = null;
    state.labHigh = null;
    state.labDiscarded = new Set();
    state.labHistory = [];
    state.labSteps = [];
    renderLabSteps();
    renderWhiteboardArray();
  }

  labToggleBtn.addEventListener('click', () => {
    if (state.status !== 'active') return;
    state.labActive = !state.labActive;
    labToggleBtn.setAttribute('aria-pressed', String(state.labActive));
    thinkingLabBar.hidden = !state.labActive;
    if (state.labActive) {
      setLabGuide(
        'Step 1: Choose Set low and click an array index to mark your starting boundary.',
        'Welcome to the Guided Thinking Lab! Use Set low, Set mid, Set high, and Mark Discarded on the whiteboard, click Record Step to save iterations, then Add to Notebook to explain your reasoning.',
        document.querySelector('[data-tool="low"]')
      );
    } else {
      setTikoState(state.lastSettledTikoState, { persistAsSettled: false });
    }
    renderWhiteboardArray();
  });

  document.querySelectorAll('.lab-tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.labTool = btn.dataset.tool;
      document.querySelectorAll('.lab-tool-btn').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
    });
  });

  labRecordBtn.addEventListener('click', () => {
    snapshotLab();
    const discarded = Array.from(state.labDiscarded).sort((a, b) => a - b);
    const summary = `low=${state.labLow ?? '?'}, mid=${state.labMid ?? '?'}, high=${state.labHigh ?? '?'}${
      discarded.length ? `, discarded=[${discarded.join(',')}]` : ''
    }`;
    state.labSteps.push(summary);
    renderLabSteps();
    setLabGuide(
      'Iteration recorded! Record another step or click Add to Notebook to write your explanation.',
      'Iteration recorded. You can record another step or click Add to Notebook to transfer your steps and explain your reasoning.',
      labToNotebookBtn
    );
  });

  labUndoBtn.addEventListener('click', () => {
    const prev = state.labHistory.pop();
    if (!prev) return;
    state.labLow = prev.labLow;
    state.labMid = prev.labMid;
    state.labHigh = prev.labHigh;
    state.labDiscarded = prev.labDiscarded;
    state.labSteps = prev.labSteps;
    renderLabSteps();
    renderWhiteboardArray();
  });

  labResetBtn.addEventListener('click', resetLabState);

  labToNotebookBtn.addEventListener('click', () => {
    const lines =
      state.labSteps.length > 0
        ? state.labSteps.map((s, i) => `Step ${i + 1}: ${s}`).join('\n')
        : `low=${state.labLow ?? '?'}, mid=${state.labMid ?? '?'}, high=${state.labHigh ?? '?'}`;
    reasoningInput.value = reasoningInput.value.trim()
      ? `${reasoningInput.value.trim()}\n${lines}`
      : lines;
    reasoningInput.focus();
  });

  // Student Voice Input (browser-native SpeechRecognition)
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;

  function stopVoiceInput() {
    if (recognition && state.isRecording) {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    }
    state.isRecording = false;
    micBtn.setAttribute('aria-pressed', 'false');
    micBtn.textContent = '🎤 Voice Input';
    if (state.status === 'active' && !state.inFlight) {
      setTikoState(state.lastSettledTikoState, { persistAsSettled: false });
    }
  }

  if (!SpeechRecognition) {
    micBtn.disabled = true;
    micStatusNote.textContent = 'Voice input is not supported in this browser. Please type your reasoning.';
  } else {
    micBtn.addEventListener('click', () => {
      if (state.status !== 'active' || state.inFlight) return;
      if (state.isRecording) {
        stopVoiceInput();
        return;
      }

      try {
        recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.continuous = true;

        recognition.onstart = () => {
          state.isRecording = true;
          micBtn.setAttribute('aria-pressed', 'true');
          micBtn.textContent = '⏹ Stop Recording';
          setTikoState('listening', { persistAsSettled: false });
        };

        recognition.onresult = (event) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            if (event.results[i].isFinal) {
              transcript += event.results[i][0].transcript;
            }
          }
          if (transcript.trim()) {
            reasoningInput.value = reasoningInput.value.trim()
              ? `${reasoningInput.value.trim()} ${transcript.trim()}`
              : transcript.trim();
          }
        };

        recognition.onerror = () => {
          micStatusNote.textContent =
            'Microphone unavailable or permission denied. You can continue typing your reasoning.';
          stopVoiceInput();
        };

        recognition.onend = () => {
          stopVoiceInput();
        };

        recognition.start();
      } catch {
        micStatusNote.textContent =
          'Could not start speech recognition. You can continue typing your reasoning.';
        stopVoiceInput();
      }
    });
  }

  // Init
  renderWhiteboardArray();
  updateStagesAndCounters();
  renderAttempts();
})();
