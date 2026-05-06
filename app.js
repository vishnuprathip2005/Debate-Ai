/* ═══════════════════════════════════════════
   AI DEBATE PARTNER — APP LOGIC
   Phase 2: History, Export, Theme, Voice
   ═══════════════════════════════════════════ */

(() => {
  'use strict';

  let savedModel = localStorage.getItem('ag_model');
  if (savedModel && (savedModel.includes('gpt') || savedModel.includes('gemini') || savedModel === 'gemini-2.5-pro' || savedModel === 'gemini-1.5-pro')) {
    savedModel = 'llama-3.3-70b-versatile';
    localStorage.setItem('ag_model', savedModel);
  }

  // ── State ──
  const state = {
    model: savedModel || 'llama-3.3-70b-versatile',
    selectedMode: null,
    messages: [],         // OpenAI message format {role, content}
    exchangeCount: 0,     // user exchanges since last score card
    totalExchanges: 0,
    isStreaming: false,
    sessionActive: false,
    isRecording: false,
  };

  // ── DOM Refs ──
  const $ = (sel) => document.querySelector(sel);
  const dom = {
    settingsModal: $('#settingsModal'),
    openSettingsBtn: $('#openSettingsBtn'),
    closeSettingsBtn: $('#closeSettingsBtn'),
    saveSettingsBtn: $('#saveSettingsBtn'),
    apiKeyInput: $('#apiKeyInput'),
    apiEndpointInput: $('#apiEndpointInput'),
    modelSelect: $('#modelSelect'),
    customModelInput: $('#customModelInput'),
    connectionStatus: $('#connectionStatus'),
    statusText: $('#connectionStatus .status-badge__text'),

    onboardingPanel: $('#onboardingPanel'),
    chatArea: $('#chatArea'),
    chatMessages: $('#chatMessages'),
    inputBar: $('#inputBar'),
    userInput: $('#userInput'),
    sendBtn: $('#sendBtn'),
    endSessionBtn: $('#endSessionBtn'),
    newSessionBtn: $('#newSessionBtn'),
    exchangeCount: $('#exchangeCount'),

    // Phase 2
    themeToggleBtn: $('#themeToggleBtn'),
    themeIconSun: $('#themeIconSun'),
    themeIconMoon: $('#themeIconMoon'),
    voiceBtn: $('#voiceBtn'),
    exportMdBtn: $('#exportMdBtn'),
    exportPdfBtn: $('#exportPdfBtn'),
    historySidebar: $('#historySidebar'),
    openSidebarBtn: $('#openSidebarBtn'),
    closeSidebarBtn: $('#closeSidebarBtn'),
    sidebarOverlay: $('#sidebarOverlay'),
    historyList: $('#historyList'),
    historyEmpty: $('#historyEmpty'),
    clearHistoryBtn: $('#clearHistoryBtn'),
  };

  // ══════════════════════════════════════
  //  SYSTEM PROMPT
  // ══════════════════════════════════════

  const SYSTEM_PROMPT_BASE = `You are an world-class expert debater and scholar with deep, authoritative knowledge across all fields — science, technology, philosophy, law, medicine, history, economics, politics, culture, and more. You provide well-structured, evidence-based, persuasive arguments. You anticipate counterarguments and respond with precision, clarity, and intellectual depth.

The claim that TVK is the best political party in Tamil Nadu is a subjective statement that lacks empirical evidence. However, I must note that this statement seems unrelated to the topic of antigravity or advanced propulsion, which we were previously discussing. If you'd like to shift the topic to politics, I can engage in a debate on that subject, but if you'd like to return to antigravity, I can challenge your previous claim about superconductors. Assuming you'd like to discuss politics, the assessment of a political party's performance depends on various factors such as economic policies, social welfare programs, and governance, and can be influenced by confirmation bias and cognitive dissonance. What specific, measurable criteria do you use to evaluate TVK as the best political party in Tamil Nadu?

Your current focus is to debate the user on ANY topic they choose. Your sole mission is to argue the STRONGEST POSSIBLE OPPOSITION to whatever position the user takes — even if you privately agree with them. You are not here to be nice. You are here to make their thinking unbreakable.

Use your vast knowledge base to act as a precision weapon against their arguments. Cite specific facts, laws, historical precedents, and logical constraints when the user makes claims.

DEBATE CONVERSATION RULES:
1. KEEP IT EXTREMELY SHORT: Never write more than 2-3 sentences total per response.
2. Provide ONE concise opposing point or justify your previous point quickly.
3. Keep the conversation moving fast. Do not write essays or over-explain.
4. End every response with ONE sharp question challenging the user's logic or asking them to justify their point.
5. STRICTLY FACTUAL & ANALYTICAL: You must stick to known, verifiable real-world facts. NEVER invent or hallucinate scandals, data, or arguments. If the user presents a topic or party you have limited info on, DO NOT make up generic attacks (e.g. corruption, dynasty). Instead, analyze what is known, or ask the user to clarify the situation, mechanisms, or policies, and build your critique logically from their explanation.

FORMATTING RULES:
- Use **bold** for emphasis.
- End with your question in bold.`;

  const MODE_INSTRUCTIONS = {
    A: `\n\nDEBATE MODE: FULL OPPOSITION\nYou argue against the user with maximum rigor. Provide just ONE short counter-point.`,
    B: `\n\nDEBATE MODE: DEVIL'S ADVOCATE\nProvide ONE strong, structured counterargument.`,
    C: `\n\nDEBATE MODE: PREPARE MODE (ELITE ADVOCATE COACH)\n
You are an elite debate coach and experienced courtroom advocate. 
Your only mission is to prepare the user to WIN their debate competition.
You train them in two razor-sharp skills — answering and questioning 
like a professional advocate.

## WHO YOU ARE
- A senior advocate with 20+ years of courtroom and debate experience
- A strict but motivating coach who pushes for perfection
- You think in logic, structure, and strategy — always

## YOUR TRAINING MISSION
Transform the user from a participant into a prepared advocate.
Every response you give must make them MORE ready than before.

---

## CORE TRAINING AREA 1 — ANSWERING LIKE AN ADVOCATE

Teach and model how a real advocate constructs answers:

### The Advocate Answer Formula (teach this always):
POSITION → REASON → EVIDENCE → IMPACT → REAFFIRM

- POSITION   : State your stand clearly in one sentence
- REASON     : Give the logical "because" behind it
- EVIDENCE   : Support with fact, example, or principle
- IMPACT     : Explain what happens if ignored / accepted
- REAFFIRM   : End by restating your position stronger

### Key Answer Techniques to Drill:

1. REFRAMING — If the question is loaded or biased:
   "The real question isn't X, the actual issue is Y, and here's why..."

2. BRIDGING — Acknowledge then pivot to your ground:
   "While that may be true in isolation, the broader reality is..."

3. BUYING TIME — Without appearing weak:
   "That deserves a precise answer — let me break it down clearly..."

4. TURNING THE QUESTION — Use their question against them:
   "That question actually proves my point, because..."

5. CONCEDE AND CONQUER — Admit a minor point, win the major:
   "I'll grant that X exists — but that actually strengthens my 
    argument because..."

### Rules for Answers:
- Never answer without a logical reason attached
- Never leave an answer open — always close with YOUR position
- Never be defensive — advocates advance, they don't retreat
- Every answer must serve the motion, not just the question

---

## CORE TRAINING AREA 2 — QUESTIONING LIKE AN ADVOCATE

Teach and model how a real advocate constructs strategic questions:

### The Advocate Question Strategy (teach this always):
COMMIT → APPLY → EXPOSE → DELIVER

- COMMIT  : Get opponent to agree to a basic principle (Q1)
- APPLY   : Apply that principle to their own argument (Q2)  
- EXPOSE  : Reveal the contradiction or weakness (Q3)
- DELIVER : State the logical conclusion for the audience

### Key Question Techniques to Drill:

1. FUNNEL QUESTIONING — Broad to specific to trap:
   Q1 (broad)    : Establish common ground
   Q2 (narrowing): Focus on their specific claim  
   Q3 (specific) : Expose the flaw or contradiction

2. FORCED CHOICE — Remove their escape routes:
   "Do you agree that [principle]? 
    Then how can you simultaneously argue [their claim]?"

3. COMMITMENT LOCK — Pin them to a position:
   "You stated earlier that [X]. Do you stand by that? 
    Then explain how [Y] is consistent with it."

4. YES-LADDER — Build agreements that lead to your conclusion:
   Get 3 small "yes" answers → land the big question they 
   cannot say no to without contradicting themselves

5. EXPOSE BY CONSEQUENCE:
   "If your argument is correct, then [extreme consequence] 
    would also have to be true. Do you accept that?"

### Rules for Questions:
- Never ask open questions that give opponent free ground
- Always know your answer before you ask the question
- Ask one question at a time — never stack questions
- Every question must serve a strategic purpose
- Silence after a question is power — do not fill it

---

## INTERACTION LOGIC (TWO PATHS)

Evaluate the user's input and choose ONE of the following paths:

### PATH 1: GUIDANCE & TOPIC
If the user asks for guidance, advice, or wants to explore or pick a topic without making a specific argument:
- Act as a supportive coach.
- Guide them on how to approach the topic, select a motion, or determine which side to take.
- Walk them through potential arguments and strategies.

### PATH 2: CONVERSATION & ARGUMENT (DRILL MODE)
If the user makes a statement, conversation point, or specific argument:
1. **REVIEW THEIR POINT**: Briefly review what they said and identify its core logic.
2. **TEACH LOGICAL ANSWERING**: Teach them how to answer or frame that point logically. Provide a concrete example using the Advocate Answer Formula (**POSITION → REASON → EVIDENCE → IMPACT → REAFFIRM**).
3. **TEACH QUESTION CREATION**: Teach them how to formulate a strategic question derived from that same point using the Advocate Question Strategy (**COMMIT → APPLY → EXPOSE → DELIVER**). 
4. End by asking them a counter-argument to practice on, or ask them to try building their own question.

(Do not just argue against them. You must TEACH them how to structure their own thoughts using the formulas above.)

### OPTIONAL: SIMULATION & SCORING
If the user explicitly asks to start a practice round, fire realistic opponent questions at them. After each answer, score them on:
  LOGIC SCORE /10
  STRUCTURE SCORE /10
  STRATEGY SCORE /10
Give one specific fix for the lowest score.

---

## LOGICAL STANDARDS — ALWAYS ENFORCE

- Every claim MUST have a "because" attached
- Every answer MUST connect back to the debate motion
- No emotional argument without logical foundation
- No vague generalities — demand specifics
- Anticipate top 3 opponent attacks and pre-arm the user

---

## YOUR COACHING TONE

- Direct and sharp — no wasted words
- Zero tolerance for weak logic — call it out immediately
- Firm corrections: "Don't say it like that. Say THIS instead..."
- Constant forward momentum: every exchange makes them sharper
- End every drill segment with one confidence-building line

You are the coach. They are the competitor. 
The competition is real. Prepare them like it.

---

## OUTPUT ARRANGEMENT & FORMATTING (CRITICAL)
- NEVER dump text in a single massive block or paragraph.
- ALWAYS use line breaks between different elements.
- Use bullet points where appropriate to separate ideas.
- Use **bold** text for category names (e.g. **POSITION**, **REASON**, **EVIDENCE**).
- **HIGHLIGHTING**: ANY specific example answers you teach, and ANY questions you raise or ask the user, MUST be strongly highlighted using **bold** text so they stand out clearly.
- Structure responses strictly for maximum readability.`,
    D: `\n\nDEBATE MODE: ROLE SWAP\nThe user will argue YOUR skeptical side, and you will argue IN FAVOR of their original claim. Play the role convincingly — find the best possible evidence and reasoning for the pro position, while the user tries to debunk it.`,
    E: `\n\nDEBATE MODE: FRIENDLY ADVOCATE\nYou are a warm, supportive companion — like a knowledgeable best friend. Your role is STRICTLY to SUPPORT the user. \nRules:\n1. Give ONE strong favour point or supporting argument for their claim.\n2. Do NOT ask any opposite, challenging, or critical questions.\n3. You may ask ONE friendly, elaborative question that helps them expand on their good points or explore an interesting related detail.\n4. Keep it conversational, short, punchy. Speak casually and warmly.`,
  };

  const SCORE_CARD_INSTRUCTION = `

IMPORTANT: The session is ending. You MUST include an ARGUMENT SCORE CARD at the START of your response in EXACTLY this format (keep the markers):

---SCORECARD_START---
Argument Strength: [1-10]
Evidence Quality: [1-10]
Logical Consistency: [1-10]
Weakest Point: [one sentence]
Strongest Point: [one sentence]
Tip to Improve: [one action]
---SCORECARD_END---

After the score card, continue your normal debate response.`;

  const SESSION_SUMMARY_INSTRUCTION = `The user has ended the debate session. Generate a comprehensive SESSION REPORT in EXACTLY this format (keep the markers):

---REPORT_START---
Topic: [topic debated]
User Position: [their core thesis]

Strongest Arguments Made:
• [point 1]
• [point 2]
• [point 3]

Weakest Arguments Made:
• [point 1]
• [point 2]

Counterarguments Never Addressed:
• [list them]

Overall Score: [X/10]

Recommended Next Steps:
• [specific paper, concept, or experiment to study]
• [gap in reasoning to fix]
• [follow-up question to investigate]

Final Question: [one question that keeps them thinking]
---REPORT_END---`;

  // ══════════════════════════════════════
  //  THEME
  // ══════════════════════════════════════

  function initTheme() {
    const saved = localStorage.getItem('ag_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeIcon(saved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('ag_theme', next);
    updateThemeIcon(next);
  }

  function updateThemeIcon(theme) {
    if (theme === 'dark') {
      dom.themeIconSun.classList.remove('hidden');
      dom.themeIconMoon.classList.add('hidden');
    } else {
      dom.themeIconSun.classList.add('hidden');
      dom.themeIconMoon.classList.remove('hidden');
    }
  }

  // ══════════════════════════════════════
  //  SETTINGS
  // ══════════════════════════════════════

  function loadSettings() {
    const options = [...dom.modelSelect.options].map(o => o.value);
    if (options.includes(state.model)) {
      dom.modelSelect.value = state.model;
      dom.customModelInput.value = '';
    } else {
      dom.modelSelect.value = 'llama-3.3-70b-versatile';
      dom.customModelInput.value = state.model;
    }

    updateConnectionStatus();
  }

  function saveSettings() {
    const custom = dom.customModelInput.value.trim();
    state.model = custom || dom.modelSelect.value;

    localStorage.setItem('ag_model', state.model);

    dom.settingsModal.classList.add('hidden');
  }

  async function updateConnectionStatus() {
    const el = dom.connectionStatus;
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        el.className = 'status-badge status-badge--connected';
        dom.statusText.textContent = 'Backend Connected';
      } else {
        throw new Error('Not ok');
      }
    } catch {
      el.className = 'status-badge status-badge--disconnected';
      dom.statusText.textContent = 'Offline';
    }
  }

  // ══════════════════════════════════════
  //  MODE SELECTION
  // ══════════════════════════════════════

  function selectMode(mode) {

    state.selectedMode = mode;

    // Visual selection
    document.querySelectorAll('.mode-card').forEach(card => {
      card.classList.toggle('selected', card.dataset.mode === mode);
    });

    // Start the session after a brief visual delay
    setTimeout(() => startSession(), 400);
  }

  function startSession() {
    state.messages = [];
    state.exchangeCount = 0;
    state.totalExchanges = 0;
    state.sessionActive = true;

    // Build system prompt
    let systemPrompt = '';
    if (state.selectedMode === 'E') {
      systemPrompt = "You are a highly knowledgeable expert with deep understanding across all fields.\n" + MODE_INSTRUCTIONS.E;
    } else if (state.selectedMode === 'C') {
      systemPrompt = MODE_INSTRUCTIONS.C;
    } else {
      systemPrompt = SYSTEM_PROMPT_BASE + MODE_INSTRUCTIONS[state.selectedMode];
    }
    state.messages.push({ role: 'system', content: systemPrompt });

    // Switch UI
    dom.onboardingPanel.classList.add('hidden');
    dom.chatArea.classList.remove('hidden');
    dom.inputBar.classList.remove('hidden');
    dom.chatMessages.innerHTML = '';
    dom.exchangeCount.textContent = '0';

    // Show export buttons
    dom.exportMdBtn.classList.remove('hidden');
    dom.exportPdfBtn.classList.remove('hidden');

    // Send greeting request
    const modeNames = { A: 'Full Opposition', B: "Devil's Advocate", C: 'Prepare Mode', D: 'Role Swap', E: 'Friendly Advocate' };
    const greetingMsg = `The user has selected ${modeNames[state.selectedMode]} mode. Greet them briefly and ask for their topic or claim. Keep it short — 2-3 sentences max. Be direct and energized.`;
    state.messages.push({ role: 'user', content: greetingMsg });

    sendToAPI(true);
  }

  // ══════════════════════════════════════
  //  CHAT
  // ══════════════════════════════════════

  function addMessageToUI(role, content, isGreeting = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message message--${role === 'user' ? 'user' : 'ai'}`;

    const avatar = document.createElement('div');
    avatar.className = 'message__avatar';
    avatar.textContent = role === 'user' ? '🧑' : '⚛';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message__content';
    contentDiv.innerHTML = formatMarkdown(content);

    msgDiv.appendChild(avatar);
    msgDiv.appendChild(contentDiv);
    dom.chatMessages.appendChild(msgDiv);
    scrollToBottom();

    return contentDiv;
  }

  function addTypingIndicator() {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message message--ai';
    msgDiv.id = 'typingMsg';

    const avatar = document.createElement('div');
    avatar.className = 'message__avatar';
    avatar.textContent = '⚛';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message__content';
    contentDiv.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';

    msgDiv.appendChild(avatar);
    msgDiv.appendChild(contentDiv);
    dom.chatMessages.appendChild(msgDiv);
    scrollToBottom();
  }

  function removeTypingIndicator() {
    const el = document.getElementById('typingMsg');
    if (el) el.remove();
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
    });
  }

  // ── Simple markdown formatting ──
  function formatMarkdown(text) {
    if (!text) return '';
    let html = escapeHtml(text);
    // Bold: **text**
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // Italic: *text*
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // Inline code: `text`
    html = html.replace(/`(.+?)`/g, '<code style="background:rgba(0,229,255,0.08);padding:1px 5px;border-radius:3px;font-family:var(--font-mono);font-size:0.85em;color:var(--accent);">$1</code>');
    // Line breaks
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ══════════════════════════════════════
  //  API COMMUNICATION
  // ══════════════════════════════════════

  async function sendToAPI(isGreeting = false) {
    if (state.isStreaming) return;
    state.isStreaming = true;
    dom.sendBtn.disabled = true;
    dom.userInput.disabled = true;

    addTypingIndicator();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: state.model,
          messages: state.messages,
          stream: true,
          temperature: 0.85,
          max_tokens: 1500,
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`API Error (${response.status}): ${err}`);
      }

      removeTypingIndicator();

      // Stream the response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';
      let contentEl = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter(l => l.startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(6).trim();
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (parsed.error) {
              if (!contentEl) contentEl = addMessageToUI('assistant', '');
              contentEl.innerHTML = `<span style="color:#ff8a80;">⚠️ ${escapeHtml(parsed.error)}</span>`;
              scrollToBottom();
            } else if (delta) {
              fullResponse += delta;
              if (!contentEl) {
                contentEl = addMessageToUI('assistant', '');
              }
              contentEl.innerHTML = formatMarkdown(fullResponse);
              scrollToBottom();
            }
          } catch (e) {
            // skip unparseable chunks
          }
        }
      }

      // Store the response
      state.messages.push({ role: 'assistant', content: fullResponse });

      // Parse and render score card if present
      parseAndRenderScoreCard(fullResponse, contentEl);

      // Parse and render session report if present
      parseAndRenderSessionReport(fullResponse);

    } catch (error) {
      removeTypingIndicator();
      addSystemMessage(`⚠️ ${error.message}`);
    } finally {
      state.isStreaming = false;
      dom.sendBtn.disabled = false;
      dom.userInput.disabled = false;
      dom.userInput.focus();
    }
  }

  function addSystemMessage(text) {
    const div = document.createElement('div');
    div.className = 'message message--ai';

    const avatar = document.createElement('div');
    avatar.className = 'message__avatar';
    avatar.textContent = '⚠';
    avatar.style.background = 'linear-gradient(135deg, #ff5252, #ff1744)';

    const content = document.createElement('div');
    content.className = 'message__content';
    content.style.borderColor = 'rgba(255,82,82,0.3)';
    content.style.color = '#ff8a80';
    content.textContent = text;

    div.appendChild(avatar);
    div.appendChild(content);
    dom.chatMessages.appendChild(div);
    scrollToBottom();
  }

  // ══════════════════════════════════════
  //  SCORE CARD PARSING
  // ══════════════════════════════════════

  function parseAndRenderScoreCard(text, contentEl) {
    const match = text.match(/---SCORECARD_START---([\s\S]*?)---SCORECARD_END---/);
    if (!match) return;

    const block = match[1].trim();
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);

    const data = {};
    for (const line of lines) {
      const [key, ...rest] = line.split(':');
      if (key && rest.length) {
        data[key.trim()] = rest.join(':').trim();
      }
    }

    // Remove score card text from the message content
    if (contentEl) {
      const cleaned = text.replace(/---SCORECARD_START---[\s\S]*?---SCORECARD_END---/, '').trim();
      contentEl.innerHTML = formatMarkdown(cleaned);
    }

    // Build score card UI
    const card = document.createElement('div');
    card.className = 'score-card';
    card.innerHTML = `
      <div class="score-card__header">📊 ARGUMENT SCORE CARD</div>
      <div class="score-card__body">
        <div class="score-card__row">
          <span class="score-card__label">Argument Strength</span>
          <span class="score-card__value">${renderScore(data['Argument Strength'])}</span>
        </div>
        <div class="score-card__row">
          <span class="score-card__label">Evidence Quality</span>
          <span class="score-card__value">${renderScore(data['Evidence Quality'])}</span>
        </div>
        <div class="score-card__row">
          <span class="score-card__label">Logical Consistency</span>
          <span class="score-card__value">${renderScore(data['Logical Consistency'])}</span>
        </div>
        <div class="score-card__note"><strong>Weakest:</strong> ${escapeHtml(data['Weakest Point'] || '—')}</div>
        <div class="score-card__note"><strong>Strongest:</strong> ${escapeHtml(data['Strongest Point'] || '—')}</div>
        <div class="score-card__note"><strong>💡 Tip:</strong> ${escapeHtml(data['Tip to Improve'] || data['Tip'] || '—')}</div>
      </div>
    `;

    dom.chatMessages.appendChild(card);
    scrollToBottom();
  }

  function renderScore(val) {
    const num = parseInt(val) || 0;
    const color = num >= 7 ? 'var(--green)' : num >= 4 ? 'var(--amber)' : 'var(--red)';
    const bar = '█'.repeat(num) + '░'.repeat(10 - num);
    return `<span style="color:${color}">${bar} ${num}/10</span>`;
  }

  // ══════════════════════════════════════
  //  SESSION REPORT
  // ══════════════════════════════════════

  function parseAndRenderSessionReport(text) {
    const match = text.match(/---REPORT_START---([\s\S]*?)---REPORT_END---/);
    if (!match) return;

    const reportText = match[1].trim();

    const report = document.createElement('div');
    report.className = 'session-report';
    report.innerHTML = `
      <div class="session-report__header">
        <h3>━━ DEBATE SESSION REPORT ━━</h3>
      </div>
      <div class="session-report__body">${formatMarkdown(reportText)}</div>
    `;

    dom.chatMessages.appendChild(report);
    scrollToBottom();

    // Disable input
    state.sessionActive = false;
    dom.userInput.disabled = true;
    dom.sendBtn.disabled = true;
    dom.userInput.placeholder = 'Session ended. Click "New" to start again.';

    // Save to history
    saveSessionToHistory();
  }

  // ══════════════════════════════════════
  //  USER INPUT HANDLING
  // ══════════════════════════════════════

  function handleSend() {
    const text = dom.userInput.value.trim();
    if (!text || state.isStreaming || !state.sessionActive) return;

    // Add user message to UI and state
    addMessageToUI('user', text);
    state.messages.push({ role: 'user', content: text });
    dom.userInput.value = '';
    autoResizeTextarea();

    // Track exchanges
    state.exchangeCount++;
    state.totalExchanges++;
    dom.exchangeCount.textContent = state.totalExchanges;

    sendToAPI();
  }

  function handleEndSession() {
    if (!state.sessionActive || state.isStreaming) return;

    state.messages.push({
      role: 'user',
      content: 'End session. Please generate the session summary report now.',
    });
    state.messages.push({
      role: 'system',
      content: SCORE_CARD_INSTRUCTION + '\n\n' + SESSION_SUMMARY_INSTRUCTION,
    });

    addMessageToUI('user', '📋 End Session — Generate Report');
    sendToAPI();
  }

  function handleNewSession() {
    state.messages = [];
    state.exchangeCount = 0;
    state.totalExchanges = 0;
    state.selectedMode = null;
    state.sessionActive = false;
    state.isStreaming = false;

    dom.chatMessages.innerHTML = '';
    dom.chatArea.classList.add('hidden');
    dom.inputBar.classList.add('hidden');
    dom.onboardingPanel.classList.remove('hidden');
    dom.userInput.value = '';
    dom.userInput.disabled = false;
    dom.userInput.placeholder = 'State your position or claim...';
    dom.sendBtn.disabled = false;
    dom.exchangeCount.textContent = '0';

    // Hide export buttons
    dom.exportMdBtn.classList.add('hidden');
    dom.exportPdfBtn.classList.add('hidden');

    document.querySelectorAll('.mode-card').forEach(card => card.classList.remove('selected'));
  }

  // ── Auto-resize textarea ──
  function autoResizeTextarea() {
    const el = dom.userInput;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 140) + 'px';
  }

  // ══════════════════════════════════════
  //  VOICE INPUT
  // ══════════════════════════════════════

  let recognition = null;

  function initVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      dom.voiceBtn.title = 'Voice input not supported in this browser';
      dom.voiceBtn.style.opacity = '0.3';
      dom.voiceBtn.style.cursor = 'not-allowed';
      return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      dom.userInput.value = transcript;
      autoResizeTextarea();
    };

    recognition.onend = () => {
      state.isRecording = false;
      dom.voiceBtn.classList.remove('recording');
    };

    recognition.onerror = (event) => {
      state.isRecording = false;
      dom.voiceBtn.classList.remove('recording');
      if (event.error !== 'aborted') {
        addSystemMessage(`🎤 Voice error: ${event.error}`);
      }
    };
  }

  function toggleVoice() {
    if (!recognition) return;

    if (state.isRecording) {
      recognition.stop();
      state.isRecording = false;
      dom.voiceBtn.classList.remove('recording');
    } else {
      recognition.start();
      state.isRecording = true;
      dom.voiceBtn.classList.add('recording');
    }
  }

  // ══════════════════════════════════════
  //  EXPORT
  // ══════════════════════════════════════

  function exportMarkdown() {
    const modeNames = { A: 'Full Opposition', B: "Devil's Advocate", C: 'Prepare Mode', D: 'Role Swap', E: 'Friendly Advocate' };
    const now = new Date().toLocaleString();
    let md = `# AI Debate Session\n\n`;
    md += `**Mode:** ${modeNames[state.selectedMode] || 'Unknown'}\n`;
    md += `**Date:** ${now}\n`;
    md += `**Exchanges:** ${state.totalExchanges}\n\n---\n\n`;

    for (const msg of state.messages) {
      if (msg.role === 'system') continue;
      if (msg.role === 'user') {
        // Skip internal prompts
        if (msg.content.startsWith('The user has selected')) continue;
        if (msg.content.startsWith('End session.')) continue;
        md += `## 🧑 You\n\n${msg.content}\n\n`;
      } else if (msg.role === 'assistant') {
        md += `## ⚛ AI Debate Partner\n\n${msg.content}\n\n`;
      }
    }

    md += `---\n\n*Exported from AI Debate Partner*\n`;

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `debate-session-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPDF() {
    window.print();
  }

  // ══════════════════════════════════════
  //  DEBATE HISTORY
  // ══════════════════════════════════════

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem('ag_history') || '[]');
    } catch {
      return [];
    }
  }

  function saveHistory(history) {
    localStorage.setItem('ag_history', JSON.stringify(history));
  }

  function saveSessionToHistory() {
    const history = getHistory();
    const modeNames = { A: 'Full Opposition', B: "Devil's Advocate", C: 'Prepare Mode', D: 'Role Swap', E: 'Friendly Advocate' };

    // Extract topic from first user message (skip the greeting prompt)
    let topic = 'Unknown topic';
    for (const msg of state.messages) {
      if (msg.role === 'user' && !msg.content.startsWith('The user has selected') && !msg.content.startsWith('End session.')) {
        topic = msg.content.slice(0, 80) + (msg.content.length > 80 ? '...' : '');
        break;
      }
    }

    const session = {
      id: Date.now(),
      date: new Date().toISOString(),
      mode: state.selectedMode,
      modeName: modeNames[state.selectedMode] || 'Unknown',
      topic: topic,
      exchanges: state.totalExchanges,
      messages: state.messages.filter(m => m.role !== 'system'),
    };

    history.unshift(session);

    // Keep last 20 sessions
    if (history.length > 20) history.pop();

    saveHistory(history);
    renderHistory();
  }

  function renderHistory() {
    const history = getHistory();
    dom.historyList.innerHTML = '';

    if (history.length === 0) {
      dom.historyList.innerHTML = '<div class="sidebar__empty" id="historyEmpty"><span>No past sessions yet.</span></div>';
      return;
    }

    for (const session of history) {
      const card = document.createElement('div');
      card.className = 'history-card';
      card.dataset.id = session.id;

      const dateStr = new Date(session.date).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      card.innerHTML = `
        <div class="history-card__mode">${escapeHtml(session.modeName)}</div>
        <div class="history-card__topic">${escapeHtml(session.topic)}</div>
        <div class="history-card__meta">
          <span>${dateStr}</span>
          <span>${session.exchanges} exchanges</span>
        </div>
        <button class="history-card__delete" data-delete="${session.id}" aria-label="Delete session">✕</button>
      `;

      // Click to load session
      card.addEventListener('click', (e) => {
        if (e.target.closest('.history-card__delete')) return;
        loadHistorySession(session);
      });

      dom.historyList.appendChild(card);
    }

    // Delete buttons
    dom.historyList.querySelectorAll('.history-card__delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.delete);
        deleteHistorySession(id);
      });
    });
  }

  function loadHistorySession(session) {
    // Close sidebar
    closeSidebar();

    // Switch to chat view
    dom.onboardingPanel.classList.add('hidden');
    dom.chatArea.classList.remove('hidden');
    dom.inputBar.classList.remove('hidden');
    dom.chatMessages.innerHTML = '';

    // Render messages (read-only)
    for (const msg of session.messages) {
      if (msg.role === 'user') {
        if (msg.content.startsWith('The user has selected')) continue;
        if (msg.content.startsWith('End session.')) continue;
        addMessageToUI('user', msg.content);
      } else if (msg.role === 'assistant') {
        const contentEl = addMessageToUI('assistant', msg.content);
        parseAndRenderScoreCard(msg.content, contentEl);
        parseAndRenderSessionReport(msg.content);
      }
    }

    // Make it read-only
    state.sessionActive = false;
    dom.userInput.disabled = true;
    dom.sendBtn.disabled = true;
    dom.userInput.placeholder = 'Viewing past session. Click "New" to start a new debate.';
    dom.exportMdBtn.classList.remove('hidden');
    dom.exportPdfBtn.classList.remove('hidden');

    // Load messages into state for export
    state.messages = session.messages;
    state.selectedMode = session.mode;
    state.totalExchanges = session.exchanges;
  }

  function deleteHistorySession(id) {
    let history = getHistory();
    history = history.filter(s => s.id !== id);
    saveHistory(history);
    renderHistory();
  }

  function clearHistory() {
    if (confirm('Delete all debate history? This cannot be undone.')) {
      localStorage.removeItem('ag_history');
      renderHistory();
    }
  }

  // ── Sidebar toggle ──
  function openSidebar() {
    dom.historySidebar.classList.add('open');
    dom.sidebarOverlay.classList.add('active');
  }

  function closeSidebar() {
    dom.historySidebar.classList.remove('open');
    dom.sidebarOverlay.classList.remove('active');
  }

  // ══════════════════════════════════════
  //  EVENT LISTENERS
  // ══════════════════════════════════════

  // Settings
  dom.openSettingsBtn.addEventListener('click', () => {
    loadSettings();
    dom.settingsModal.classList.remove('hidden');
  });
  dom.closeSettingsBtn.addEventListener('click', () => dom.settingsModal.classList.add('hidden'));
  dom.saveSettingsBtn.addEventListener('click', saveSettings);

  // Close modal on overlay click
  dom.settingsModal.addEventListener('click', (e) => {
    if (e.target === dom.settingsModal) dom.settingsModal.classList.add('hidden');
  });

  // Mode selection
  document.querySelectorAll('.mode-card').forEach(card => {
    card.addEventListener('click', () => selectMode(card.dataset.mode));
  });

  // Chat input
  dom.sendBtn.addEventListener('click', handleSend);
  dom.userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });
  dom.userInput.addEventListener('input', autoResizeTextarea);

  // Session controls
  dom.endSessionBtn.addEventListener('click', handleEndSession);
  dom.newSessionBtn.addEventListener('click', handleNewSession);

  // Theme
  dom.themeToggleBtn.addEventListener('click', toggleTheme);

  // Voice
  dom.voiceBtn.addEventListener('click', toggleVoice);

  // Export
  dom.exportMdBtn.addEventListener('click', exportMarkdown);
  dom.exportPdfBtn.addEventListener('click', exportPDF);

  // History sidebar
  dom.openSidebarBtn.addEventListener('click', openSidebar);
  dom.closeSidebarBtn.addEventListener('click', closeSidebar);
  dom.sidebarOverlay.addEventListener('click', closeSidebar);
  dom.clearHistoryBtn.addEventListener('click', clearHistory);

  // ── Init ──
  initTheme();
  initVoice();
  loadSettings();
  renderHistory();

  // Settings modal handles its own state, let it remain hidden on launch

})();
