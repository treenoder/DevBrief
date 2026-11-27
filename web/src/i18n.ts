import type {
  DevBriefSession,
  ReviewCategory,
  SessionPhase,
  VerificationKind,
} from './types';

export type Lang = 'en' | 'ru';

export interface Translations {
  // Sidebar
  liveConnected: string;
  reconnecting: string;
  refreshList: string;
  searchPlaceholder: string;
  noSessionsHint: string;
  deleteConfirm: (id: string) => string;
  deleteSession: string;
  stepsShort: string;
  questionsShort: string;
  reviewShort: string;
  testsShort: string;
  phases: Record<SessionPhase, string>;

  // Header
  phaseLabel: string;
  waitingAgent: string;
  reviewComments: string;
  copyPromptTitle: string;
  promptCopied: string;
  promptForCursor: string;
  toggleTheme: string;
  agentWorking: string;
  tabOnboarding: string;
  tabReview: string;
  tabVerification: string;
  newCount: (n: number) => string;

  // Empty welcome
  welcomeTitle: string;
  welcomeDesc: string;
  welcomeSnippet: string;

  // Onboarding
  onboardingEmptyTitle: string;
  onboardingEmptyDesc: string;
  oneScreenMap: string;
  businessGoal: string;
  whyNow: string;
  relevantDocs: string;
  openInCursor: string;
  dataFlowTitle: string;
  sideBySide: string;
  asIsBtn: string;
  toBeBtn: string;
  asIsBadge: string;
  toBeBadge: string;
  termLabel: string;
  explainEvenSimpler: string;
  close: string;
  analogyLabel: string;
  whereUsedLabel: string;
  walkthroughTitle: string;
  walkthroughSubtitle: string;
  understoodProgress: (done: number, total: number, pct: number) => string;
  stepPrefix: (n: number) => string;
  understood: string;
  markUnderstood: string;
  explainSimpler: string;
  causeEffect: string;
  techDetailsAndCode: (n: number) => string;
  askPresets: string[];
  askPlaceholder: string;
  cancel: string;
  sendQuestion: string;
  yourQuestion: string;
  agentReply: string;
  awaitingCursorReply: string;
  blastRadiusTitle: string;
  approveInvariant: string;
  howItWorksNow: string;
  whatCouldBreak: string;
  invariantRule: string;
  dbOrApiFact: string;
  openQuestionsTitle: string;
  specApprovedBtn: string;
  approveSpecBtn: string;
  noOpenQuestions: string;
  agentDefaultAssumption: string;
  customAnswerPlaceholder: string;
  save: string;
  glossaryTitle: (n: number) => string;
  glossaryFilterPlaceholder: string;
  simplerBtn: string;
  explainTermPrompt: (term: string) => string;

  // Review
  reviewEmptyTitle: string;
  reviewEmptyDesc: string;
  filterFocus: (n: number) => string;
  filterStackBridge: string;
  filterAll: (n: number) => string;
  filterBoilerplate: (n: number) => string;
  approvedProgress: (done: number, total: number) => string;
  goToVerification: string;
  verdictOk: string;
  verdictAskWhy: string;
  verdictFix: string;
  beforeLabel: string;
  afterLabel: string;
  agentDecisionPoint: string;
  stackBridgeLabel: string;
  keyDiff: (n: number) => string;
  openInCursorArrow: string;
  reviewCommentPlaceholder: string;
  saveComment: string;
  agentResolution: string;
  categories: Record<ReviewCategory, string>;

  // Verification
  verificationEmptyTitle: string;
  verificationEmptyDesc: string;
  passedByAgent: (done: number, total: number) => string;
  verifiedByHuman: (done: number, total: number) => string;
  pbiClosed: string;
  closePbi: string;
  verdictVerified: string;
  verdictRecheck: string;
  expectedOutcome: string;
  actualOutcome: string;
  beforeShort: string;
  afterShort: string;
  recheckPlaceholder: string;
  sendRecheck: string;
  livingDocsTitle: string;
  appliedDoc: string;
  approveDocUpdate: string;
  skipDoc: string;
  reasonLabel: string;
  verificationKinds: Record<VerificationKind, string>;
}

const EN: Translations = {
  liveConnected: 'Live SSE connected',
  reconnecting: 'Reconnecting...',
  refreshList: 'Refresh sessions',
  searchPlaceholder: 'Search PBI or task...',
  noSessionsHint: 'No sessions yet. Ask Cursor to start a PBI with devbrief, or run devbrief demo.',
  deleteConfirm: (id) => `Delete session ${id}?`,
  deleteSession: 'Delete session',
  stepsShort: 'Steps',
  questionsShort: 'Questions',
  reviewShort: 'Review',
  testsShort: 'Checks',
  phases: {
    onboarding: 'Onboarding',
    spec_approved: 'Spec OK',
    implementing: 'Building',
    review: 'Review',
    verification: 'Verify',
    done: 'Done',
  },

  phaseLabel: 'Phase',
  waitingAgent: 'Waiting for agent',
  reviewComments: 'Review items',
  copyPromptTitle: 'Copy ready-to-paste prompt for Cursor so the agent picks up your questions, answers, and review feedback',
  promptCopied: 'Prompt copied!',
  promptForCursor: 'Prompt for Cursor',
  toggleTheme: 'Toggle theme',
  agentWorking: 'Agent working:',
  tabOnboarding: '1. Context Onboarding',
  tabReview: '2. Decision-First Review',
  tabVerification: '3. Regressions & Evidence',
  newCount: (n) => `${n} new`,

  welcomeTitle: 'Welcome to DevBrief',
  welcomeDesc:
    'A local MCP-controlled workbench for external AI agents (Cursor). Onboard into complex tasks step-by-step, review changes by behavioral risk, and verify regressions with concrete evidence.',
  welcomeSnippet: `# 1. Initialize Cursor rules & MCP in your monorepo:
devbrief init

# 2. Explore an interactive Python + C# demo:
devbrief demo

# 3. In Cursor chat:
"Start PBI #12345 using devbrief — onboard me into the context first"`,

  onboardingEmptyTitle: 'Waiting for agent briefing',
  onboardingEmptyDesc:
    'Ask Cursor to populate this session using MCP tools devbrief_set_overview and devbrief_upsert_walkthrough.',
  oneScreenMap: '1-Screen Task Map',
  businessGoal: 'BUSINESS GOAL',
  whyNow: 'CONTEXT / WHY NOW',
  relevantDocs: 'Relevant specs & docs from monorepo root:',
  openInCursor: 'Open in Cursor',
  dataFlowTitle: 'Data & Service Flow (AS-IS → TO-BE)',
  sideBySide: 'Side by side',
  asIsBtn: 'AS-IS',
  toBeBtn: 'TO-BE',
  asIsBadge: 'AS-IS (current)',
  toBeBadge: 'TO-BE (after PBI)',
  termLabel: 'Term',
  explainEvenSimpler: 'Explain even simpler',
  close: 'Close',
  analogyLabel: 'Analogy:',
  whereUsedLabel: 'Where used:',
  walkthroughTitle: 'Incremental Walkthrough (Step by Step)',
  walkthroughSubtitle:
    'Click highlighted glossary terms for definitions. Unclear step? Click "Explain simpler" to queue a question for the agent.',
  understoodProgress: (done, total, pct) => `Understood ${done}/${total} (${pct}%)`,
  stepPrefix: (n) => `Step ${n}`,
  understood: 'Understood',
  markUnderstood: 'Mark understood',
  explainSimpler: 'Explain simpler',
  causeEffect: 'Cause → Effect: ',
  techDetailsAndCode: (n) => `Technical details & code (${n})`,
  askPresets: [
    'Explain simpler like to a beginner with an analogy',
    'Show a real example row from the database for this step',
    'How does this map to our Python stack?',
    'What happens if this service crashes mid-flight?',
  ],
  askPlaceholder: 'What is unclear in this step? The agent will reply right here...',
  cancel: 'Cancel',
  sendQuestion: 'Send question to agent',
  yourQuestion: 'Your question:',
  agentReply: 'Agent reply:',
  awaitingCursorReply: 'Waiting for Cursor reply (click "Prompt for Cursor" in the header)',
  blastRadiusTitle: 'Blast Radius & Invariants — What MUST NOT Break',
  approveInvariant: 'Approve invariant',
  howItWorksNow: 'HOW IT CURRENTLY WORKS',
  whatCouldBreak: 'WHAT COULD BREAK',
  invariantRule: 'Invariant (must stay true): ',
  dbOrApiFact: 'DB / API fact:',
  openQuestionsTitle: 'Open Questions & Agent Assumptions',
  specApprovedBtn: 'Context & Spec Approved ✓',
  approveSpecBtn: 'Approve Context → Allow Implementation',
  noOpenQuestions: 'No ambiguities found — you can approve the context and start implementation.',
  agentDefaultAssumption: 'Agent default assumption:',
  customAnswerPlaceholder: 'Or write your own answer / constraint...',
  save: 'Save',
  glossaryTitle: (n) => `Task Glossary (${n})`,
  glossaryFilterPlaceholder: 'Filter terms...',
  simplerBtn: 'Simpler',
  explainTermPrompt: (term) =>
    `Explain the term "${term}" even more simply using a concrete example from our codebase.`,

  reviewEmptyTitle: 'No decision-first review cards yet',
  reviewEmptyDesc:
    'After implementation, ask Cursor to group changes by behavioral impact & risk via devbrief_publish_review.',
  filterFocus: (n) => `Focus (no boilerplate) (${n})`,
  filterStackBridge: 'New Stack Bridge',
  filterAll: (n) => `All (${n})`,
  filterBoilerplate: (n) => `Boilerplate (${n})`,
  approvedProgress: (done, total) => `Approved: ${done}/${total}`,
  goToVerification: 'Proceed to Verification & Evidence',
  verdictOk: 'Approve',
  verdictAskWhy: 'Ask Why',
  verdictFix: 'Request Change',
  beforeLabel: 'BEFORE',
  afterLabel: 'AFTER',
  agentDecisionPoint: 'Agent decision point (why this approach): ',
  stackBridgeLabel: 'Stack Bridge (mental model translation): ',
  keyDiff: (n) => `Focused diff (${n})`,
  openInCursorArrow: 'Open in Cursor →',
  reviewCommentPlaceholder: 'Comment on this card (question or change request for the agent)...',
  saveComment: 'Save comment',
  agentResolution: 'Agent resolution: ',
  categories: {
    contract: 'Contract / API',
    database: 'Database',
    business_logic: 'Business Logic',
    agent_decision: 'Agent Decision',
    new_stack_bridge: 'New Stack Bridge',
    security: 'Security / Auth',
    boilerplate: 'Boilerplate (skippable)',
  },

  verificationEmptyTitle: 'Verification & evidence pack is empty',
  verificationEmptyDesc:
    'Ask Cursor to start services locally, verify the feature + Blast Radius regressions, and attach screenshots/SQL/logs via devbrief_set_verification_plan and devbrief_attach_evidence.',
  passedByAgent: (done, total) => `Passed by agent: ${done}/${total}`,
  verifiedByHuman: (done, total) => `Verified by you: ${done}/${total}`,
  pbiClosed: 'PBI Completed ✓',
  closePbi: 'Complete & Close PBI',
  verdictVerified: 'Verified',
  verdictRecheck: 'Re-check',
  expectedOutcome: 'EXPECTED OUTCOME',
  actualOutcome: 'ACTUAL OUTCOME',
  beforeShort: 'BEFORE',
  afterShort: 'AFTER',
  recheckPlaceholder: 'Ask the agent to re-check or capture an extra edge case...',
  sendRecheck: 'Request re-check',
  livingDocsTitle: 'Living Documentation Updates (keep root specs accurate)',
  appliedDoc: 'Applied ✓',
  approveDocUpdate: 'Approve update',
  skipDoc: 'Skip',
  reasonLabel: 'Reason:',
  verificationKinds: {
    feature: 'New Feature',
    regression: 'Regression (Blast Radius)',
    edge_case: 'Edge Case',
    db_check: 'DB Check',
  },
};

const RU: Translations = {
  liveConnected: 'Live SSE подключён',
  reconnecting: 'Переподключение...',
  refreshList: 'Обновить список',
  searchPlaceholder: 'Поиск PBI или задачи...',
  noSessionsHint: 'Сессий пока нет. Попроси Cursor начать PBI через devbrief или запусти devbrief demo.',
  deleteConfirm: (id) => `Удалить сессию ${id}?`,
  deleteSession: 'Удалить сессию',
  stepsShort: 'Шаги',
  questionsShort: 'Вопросы',
  reviewShort: 'Ревью',
  testsShort: 'Тесты',
  phases: {
    onboarding: 'Погружение',
    spec_approved: 'Спека ОК',
    implementing: 'В работе',
    review: 'Ревью',
    verification: 'Проверка',
    done: 'Готово',
  },

  phaseLabel: 'Фаза',
  waitingAgent: 'Ждёт ответа агента',
  reviewComments: 'Замечания ревью',
  copyPromptTitle: 'Скопировать готовый промпт для Cursor, чтобы агент забрал твои вопросы, ответы и замечания',
  promptCopied: 'Промпт скопирован!',
  promptForCursor: 'Промпт для Cursor',
  toggleTheme: 'Переключить тему',
  agentWorking: 'Агент работает:',
  tabOnboarding: '1. Погружение в контекст',
  tabReview: '2. Смысловое ревью',
  tabVerification: '3. Регрессии и эвиденсы',
  newCount: (n) => `${n} новых`,

  welcomeTitle: 'Добро пожаловать в DevBrief',
  welcomeDesc:
    'Локальное рабочее пространство, которым полностью управляют внешние агенты (Cursor через MCP). Помогает порционно погружаться в контекст задачи, ревьюить решения по смыслу и контролировать регрессии с эвиденсами.',
  welcomeSnippet: `# 1. Инициализировать правила и MCP в монорепе:
devbrief init

# 2. Посмотреть интерактивный пример (Python + C#):
devbrief demo

# 3. В чате Cursor:
"Начни PBI #12345 через devbrief — сначала погрузи меня в контекст"`,

  onboardingEmptyTitle: 'Ожидаем брифинг от агента',
  onboardingEmptyDesc:
    'Попроси Cursor наполнить эту сессию через MCP-тулы devbrief_set_overview и devbrief_upsert_walkthrough.',
  oneScreenMap: 'Карта задачи на 1 экран',
  businessGoal: 'ЗАЧЕМ ЭТО БИЗНЕСУ',
  whyNow: 'КОНТЕКСТ / ПОЧЕМУ СЕЙЧАС',
  relevantDocs: 'Релевантные спеки и доки из корня монорепы:',
  openInCursor: 'Открыть в Cursor',
  dataFlowTitle: 'Схема потоков данных (AS-IS → TO-BE)',
  sideBySide: 'Рядом',
  asIsBtn: 'Как сейчас',
  toBeBtn: 'Как станет',
  asIsBadge: 'AS-IS (сейчас)',
  toBeBadge: 'TO-BE (после PBI)',
  termLabel: 'Термин',
  explainEvenSimpler: 'Объясни ещё проще',
  close: 'Закрыть',
  analogyLabel: 'Аналогия:',
  whereUsedLabel: 'Где встречается:',
  walkthroughTitle: 'Порционное погружение (шаг за шагом)',
  walkthroughSubtitle:
    'Кликай на подсвеченные термины. Если шаг неясен — жми «Объясни проще», вопрос уйдёт агенту.',
  understoodProgress: (done, total, pct) => `Понято ${done} из ${total} (${pct}%)`,
  stepPrefix: (n) => `Шаг ${n}`,
  understood: 'Понятно',
  markUnderstood: 'Отметить понятым',
  explainSimpler: 'Объясни проще',
  causeEffect: 'Причина → Следствие: ',
  techDetailsAndCode: (n) => `Технические детали и код (${n})`,
  askPresets: [
    'Объясни проще, как новичку, с простой аналогией',
    'Покажи пример реальных данных из БД для этого шага',
    'Как это соотносится с нашим Python-стеком?',
    'Что случится, если этот сервис упадёт посередине?',
  ],
  askPlaceholder: 'Что именно непонятно в этом шаге? Агент ответит прямо сюда...',
  cancel: 'Отмена',
  sendQuestion: 'Отправить вопрос агенту',
  yourQuestion: 'Твой вопрос:',
  agentReply: 'Ответ агента:',
  awaitingCursorReply: 'Ожидает ответа Cursor (нажми «Промпт для Cursor» в шапке)',
  blastRadiusTitle: 'Зона риска (Blast Radius) и инварианты — что НЕЛЬЗЯ сломать',
  approveInvariant: 'Утвердить инвариант',
  howItWorksNow: 'КАК РАБОТАЕТ СЕЙЧАС',
  whatCouldBreak: 'ЧТО МОЖЕТ СЛОМАТЬСЯ',
  invariantRule: 'Инвариант (обязательное правило): ',
  dbOrApiFact: 'Факт из БД/API:',
  openQuestionsTitle: 'Открытые вопросы и допущения агента',
  specApprovedBtn: 'Контекст и спека утверждены ✓',
  approveSpecBtn: 'Утвердить контекст → разрешить агенту писать код',
  noOpenQuestions: 'Неоднозначностей не найдено — можно утверждать контекст и переходить к реализации.',
  agentDefaultAssumption: 'Допущение агента по умолчанию:',
  customAnswerPlaceholder: 'Или напиши свой ответ / уточнение...',
  save: 'Сохранить',
  glossaryTitle: (n) => `Словарь терминов этой задачи (${n})`,
  glossaryFilterPlaceholder: 'Фильтр по терминам...',
  simplerBtn: 'Ещё проще',
  explainTermPrompt: (term) =>
    `Объясни термин "${term}" ещё проще, на конкретном примере из нашего проекта.`,

  reviewEmptyTitle: 'Карточек смыслового ревью пока нет',
  reviewEmptyDesc:
    'После реализации попроси Cursor сгруппировать изменения по смыслу и рискам через devbrief_publish_review.',
  filterFocus: (n) => `Важное (без бойлерплейта) (${n})`,
  filterStackBridge: 'Перевод нового стека',
  filterAll: (n) => `Все (${n})`,
  filterBoilerplate: (n) => `Бойлерплейт (${n})`,
  approvedProgress: (done, total) => `Одобрено: ${done}/${total}`,
  goToVerification: 'Перейти к проверкам и эвиденсам',
  verdictOk: 'Ок',
  verdictAskWhy: 'Почему так?',
  verdictFix: 'Исправить',
  beforeLabel: 'БЫЛО',
  afterLabel: 'СТАЛО',
  agentDecisionPoint: 'Точка решения агента (почему так): ',
  stackBridgeLabel: 'Перевод на знакомый стек (ментальная модель): ',
  keyDiff: (n) => `Ключевой diff (${n})`,
  openInCursorArrow: 'Открыть в Cursor →',
  reviewCommentPlaceholder: 'Комментарий к этой карточке (вопрос агенту или что поправить)...',
  saveComment: 'Сохранить коммент',
  agentResolution: 'Ответ / правка агента: ',
  categories: {
    contract: 'Контракт / API',
    database: 'База данных',
    business_logic: 'Бизнес-логика',
    agent_decision: 'Решение агента',
    new_stack_bridge: 'Новый стек (перевод)',
    security: 'Безопасность / Права',
    boilerplate: 'Бойлерплейт (можно пропустить)',
  },

  verificationEmptyTitle: 'Пакет проверок и эвиденсов пока пуст',
  verificationEmptyDesc:
    'Попроси Cursor поднять сервисы локально, прогнать фичу и регрессии из Blast Radius и приложить скриншоты/SQL/API-логи через devbrief_set_verification_plan и devbrief_attach_evidence.',
  passedByAgent: (done, total) => `Пройдено агентом: ${done}/${total}`,
  verifiedByHuman: (done, total) => `Принято тобой: ${done}/${total}`,
  pbiClosed: 'PBI закрыт ✓',
  closePbi: 'Завершить и закрыть PBI',
  verdictVerified: 'Принято',
  verdictRecheck: 'Перепроверить',
  expectedOutcome: 'ОЖИДАЕМЫЙ РЕЗУЛЬТАТ',
  actualOutcome: 'ФАКТИЧЕСКИЙ РЕЗУЛЬТАТ',
  beforeShort: 'ДО',
  afterShort: 'ПОСЛЕ',
  recheckPlaceholder: 'Что ещё проверить или какой кейс доснять агенту...',
  sendRecheck: 'Отправить на перепроверку',
  livingDocsTitle: 'Обновление живой документации (чтобы не терять контекст в будущих задачах)',
  appliedDoc: 'Применено ✓',
  approveDocUpdate: 'Обновить док',
  skipDoc: 'Пропустить',
  reasonLabel: 'Причина:',
  verificationKinds: {
    feature: 'Новая фича',
    regression: 'Регрессия (Blast Radius)',
    edge_case: 'Граничный случай',
    db_check: 'Проверка БД',
  },
};

export function getTranslations(lang: Lang): Translations {
  return lang === 'ru' ? RU : EN;
}

export function buildLocalizedCursorPrompt(session: DevBriefSession, lang: Lang): string {
  const pendingFb = session.feedback.filter((f) => f.status === 'pending').length;
  const reviewActions = session.reviewCards.filter(
    (c) => c.humanVerdict === 'request_change' || c.humanVerdict === 'ask_why'
  ).length;
  const rechecks = session.verificationScenarios.filter((v) => v.humanVerdict === 'recheck').length;
  const approvedDocs = session.docUpdates.filter((d) => d.status === 'approved').length;

  if (lang === 'ru') {
    const parts: string[] = [];
    if (pendingFb > 0) parts.push(`${pendingFb} вопрос(ов) на объяснение`);
    if (reviewActions > 0) parts.push(`${reviewActions} замечаний по ревью`);
    if (rechecks > 0) parts.push(`${rechecks} сценариев на перепроверку`);
    if (approvedDocs > 0) parts.push(`${approvedDocs} согласованных обновлений доков`);

    if (parts.length > 0) {
      return `Вызови devbrief_get_human_feedback для сессии "${session.id}" — там ${parts.join(', ')}. Ответь на вопросы через devbrief_reply_to_feedback и отработай замечания.`;
    }
    if (session.phase === 'spec_approved') {
      return `Контекст и инварианты в DevBrief для сессии "${session.id}" утверждены. Вызови devbrief_get_human_feedback, учти мои ответы и приступай к реализации. После реализации подготовь смысловое ревью через devbrief_publish_review.`;
    }
    if (session.phase === 'verification') {
      return `Собери/обнови матрицу проверок и эвиденсы (скриншоты, API/БД) в DevBrief для сессии "${session.id}" через devbrief_set_verification_plan и devbrief_attach_evidence.`;
    }
    return `Вызови devbrief_get_human_feedback для сессии "${session.id}" и продолжи работу с учётом текущего состояния.`;
  }

  const parts: string[] = [];
  if (pendingFb > 0) parts.push(`${pendingFb} clarification question(s)`);
  if (reviewActions > 0) parts.push(`${reviewActions} review action item(s)`);
  if (rechecks > 0) parts.push(`${rechecks} verification re-check(s)`);
  if (approvedDocs > 0) parts.push(`${approvedDocs} approved doc update(s)`);

  if (parts.length > 0) {
    return `Call devbrief_get_human_feedback for session "${session.id}" — there are ${parts.join(', ')}. Reply to questions via devbrief_reply_to_feedback and address all feedback.`;
  }
  if (session.phase === 'spec_approved') {
    return `Context and invariants in DevBrief for session "${session.id}" are approved. Call devbrief_get_human_feedback, apply my answers, and start implementing. Once done, publish a decision-first review via devbrief_publish_review.`;
  }
  if (session.phase === 'verification') {
    return `Update the verification matrix and attach concrete evidence (screenshots, API/DB proofs) in DevBrief for session "${session.id}" via devbrief_set_verification_plan and devbrief_attach_evidence.`;
  }
  return `Call devbrief_get_human_feedback for session "${session.id}" and continue from the current state.`;
}
