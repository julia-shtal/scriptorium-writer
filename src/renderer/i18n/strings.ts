/**
 * Hand-rolled RU/EN string dictionary for all app chrome + renderer-surfaced
 * system messages (M26). Author content is never in here.
 *
 * `en` is typed `: Dictionary` (= `typeof ru`) so the compiler forces `en` to
 * carry every key `ru` has — the completeness guarantee an i18n library would
 * otherwise provide. `ru` is the shape authority; mirror it key-for-key in `en`.
 *
 * Only the `nav` section exists so far; later M26 tasks add the rest.
 */

export const ru = {
  nav: {
    // Sidebar section headers (Sidebar.tsx)
    sectionWork: 'РАБОТА',
    sectionGeneral: 'ОБЩЕЕ',
    // WORK nav items (Sidebar.tsx)
    editor: 'Редактор',
    chapters: 'Главы',
    story: 'О работе',
    versions: 'История версий',
    notes: 'Заметки',
    search: 'Поиск',
    statistics: 'Статистика',
    // GENERAL nav items (Sidebar.tsx)
    library: 'Библиотека',
    settings: 'Настройки',
    // Sidebar chrome (Sidebar.tsx)
    bookTitle: 'Моя книга',
    collapseSidebar: 'Свернуть меню',
    expandSidebar: 'Показать меню',
    // Frame chrome (AppFrame.tsx)
    exitFocus: 'Выйти из фокуса'
  },
  // Story-status labels (Library + Story-info views), keyed by StoryStatus.
  status: { draft: 'черновик', in_progress: 'в работе', done: 'готово' },
  // Plural noun forms for count+noun phrases. Callers compose `${count} ${plural(...)}`
  // via `plural()` (src/renderer/i18n/plural.ts). RU uses one/few/many; EN sets few=many.
  plurals: {
    words: { one: 'слово', few: 'слова', many: 'слов' },
    chapters: { one: 'глава', few: 'главы', many: 'глав' },
    fixes: { one: 'исправление', few: 'исправления', many: 'исправлений' },
    // Accusative, for «переместить в корзину 2 работы» (ImportLibraryDialog).
    storiesAcc: { one: 'работу', few: 'работы', many: 'работ' }
  },
  // Settings view (SettingsView.tsx)
  settings: {
    title: 'Настройки',
    loading: 'Загрузка настроек…',
    language: 'Язык интерфейса',
    languageRu: 'Русский',
    languageEn: 'English',
    autosaveSec: 'Автосохранение, сек',
    spellLanguages: 'Языки проверки',
    webSpellcheckNote:
      'На планшете проверка орфографии выполняется системой устройства — набор языков зависит от клавиатуры и настроек Android, а не от приложения.',
    font: 'Шрифт',
    fontSizePx: 'Размер шрифта, px',
    minimalFooter: 'Минимальная нижняя панель',
    versionsPerChapter: 'Версий на главу',
    libraryFolder: 'Папка библиотеки',
    reveal: 'показать',
    // MC3, shown INSTEAD of the raw path where capabilities.libraryLocation is
    // 'androidDocuments' (see platform.ts): the real value there is an internal
    // `/storage/emulated/0/Documents/Scriptorium-Writer` string that tells a tablet user
    // nothing about where to look in her file manager. Lives in `settings` rather than
    // beside `exportLocation` because that namespace is scoped to export surfaces (see its
    // comment) — this names the LIBRARY, and SettingsView is its only consumer.
    // COUPLING: the folder name mirrors LIBRARY_FOLDER in src/platform/capacitor/roots.ts.
    // Rename that constant and this string starts lying about where the books are.
    libraryInDocuments: 'Документы / Scriptorium-Writer',
    exportLibrary: 'Экспортировать библиотеку',
    exporting: 'Экспорт…',
    // M31: library import (SettingsView → ImportLibraryDialog).
    importLibrary: 'Импортировать библиотеку…',
    importingLibrary: 'Чтение архива…',
    librarySaved: 'Библиотека сохранена:',
    storageHeading: 'Хранилище',
    storagePersisted: 'Данные хранятся постоянно на этом устройстве.',
    storageNotPersisted:
      'Браузер может удалить данные приложения при нехватке места. Регулярно сохраняйте резервную копию библиотеки.',
    storageUsage: 'Занято {used} из {total}'
  },
  // Library view (LibraryView.tsx)
  library: {
    title: 'Библиотека',
    createPlaceholder: 'Название новой работы',
    createButton: 'создать',
    // Chapter/word counts on each card. `{chapters}`/`{words}` are already-composed
    // pluralized phrases (e.g. "12 глав", "3400 слов"); this is just the separator.
    meta: '{chapters} · {words}',
    empty: 'Пока нет работ. Создайте первую.',
    deleteConfirmTitle: 'Удалить работу?',
    deleteConfirmMessage: '«{title}» будет перемещена в корзину.'
  },
  // Chapters view (ChaptersView.tsx)
  chapters: {
    noStory: 'Нет открытой работы.',
    // Header with chapter count. `{count}` is a number (heading, not a count+noun phrase).
    heading: 'Главы · {count}',
    addChapter: 'глава',
    import: 'Импортировать…',
    open: 'открыть',
    exportChapter: 'Экспортировать главу',
    untitled: 'Без названия',
    // Placeholder row for a chapter whose file could not be read. Startup recovery is
    // what fixes it; the row exists so the chapter is never silently absent from the list.
    missingFile: 'Файл главы не найден',
    deleteConfirmTitle: 'Удалить главу?',
    deleteConfirmMessage: '«{title}» будет перемещена в корзину.'
  },
  // Editor toolbar button tooltips (Toolbar.tsx). Mostly `title=` attributes.
  toolbar: {
    italic: 'Курсив',
    bold: 'Полужирный',
    strike: 'Зачёркнутый',
    alignLeft: 'По левому краю',
    alignCenter: 'По центру',
    alignRight: 'По правому краю',
    undo: 'Отменить',
    redo: 'Повторить',
    redLine: 'Красная строка',
    footnote: 'Сноска',
    sceneDivider: 'Разделитель сцен',
    cleanup: 'Чистка текста: слипшиеся запятые, лишние пробелы, короткое тире → длинное',
    cleanupEmpty: 'Нечего чистить',
    findReplace: 'Найти и заменить (Ctrl+F)'
  },
  // Editor surface chrome: empty-state, chapter-head controls (EditorView.tsx),
  // footer save/word status (EditorFooter.tsx), and cleanup-wand action bar
  // (WandActionBar.tsx). Author content (chapter body/title) is never here.
  editor: {
    // Empty state shown when no work is open (EditorView.tsx).
    emptyTitle: 'Нет открытой работы.',
    // `{before}`/`{link}`/`{after}` wrap the inline "Библиотеке" link button.
    emptyBefore: 'Создайте новую работу в ',
    emptyLink: 'Библиотеке',
    emptyAfter: ', затем начните писать.',
    // Chapter-head icon tooltips (EditorView.tsx).
    versionHistory: 'История версий',
    focusMode: 'Режим фокуса',
    minimalFooter: 'Минимальная нижняя панель',
    export: 'Экспорт',
    // Footer save-status (EditorFooter.tsx).
    saving: 'сохранение…',
    saveError: 'ошибка сохранения',
    // `{time}` is the locale-formatted save time.
    savedAt: 'сохранено {time}',
    unsaved: 'не сохранено',
    editing: 'редактирование…',
    retry: 'повторить',
    mdWarning: '⚠ копия .md не сохранена',
    // Selection word-count suffix. `{phrase}` is an already-composed pluralized
    // phrase (e.g. "3 слова"); the total word count is rendered directly, no template.
    selected: ' · выделено {phrase}',
    save: 'Сохранить',
    // Cleanup-wand action bar (WandActionBar.tsx). `{label}` is the pluralized
    // fix-count phrase composed via plural(count, plurals.fixes, language).
    wandPreview: 'Предпросмотр чистки текста',
    wandFound: 'Найдено {label}',
    wandCancel: 'Отмена',
    wandCancelTitle: 'Отмена (Esc)',
    wandApply: 'Применить',
    wandApplyTitle: 'Применить (Enter)',
    // Footnote node-view chrome (FootnoteView.tsx). The footnote's actual text,
    // typed by the author, is content and never routed here.
    footnotePlaceholder: 'Текст сноски…',
    footnoteClose: 'Закрыть',
    footnoteEmpty: '(пустая сноска)'
  },
  // Find & Replace bar (FindReplaceBar.tsx). Chrome only — the user's search
  // query/replacement text is author input and is never routed through here.
  findReplace: {
    dialogLabel: 'Найти и заменить',
    findPlaceholder: 'Найти',
    replacePlaceholder: 'Заменить на',
    caseSensitive: 'Учитывать регистр',
    caseSensitiveLabel: 'Аа',
    wholeWord: 'Слово целиком',
    wholeWordLabel: '|Слово|',
    prev: 'Предыдущее (Shift+Enter / Shift+F3)',
    next: 'Следующее (Enter / F3)',
    replace: 'Заменить',
    replaceAll: 'Заменить всё (Ctrl+Alt+Enter)',
    replaceAllButton: 'Заменить всё',
    close: 'Закрыть (Esc)',
    noMatches: 'Нет совпадений',
    // `{count}` is a number (a "Replaced: N" status, not a count+noun phrase).
    replacedN: 'Заменено: {count}',
    // Match-position indicator. `{current}`/`{total}` are numbers.
    position: '{current} / {total}'
  },
  // Story-info view (StoryInfoView.tsx). Chrome only — the story title,
  // description, and tags the author types are content and never routed here.
  storyInfo: {
    noStory: 'Нет открытой работы.',
    heading: 'О работе',
    titleLabel: 'Название',
    descriptionLabel: 'Описание',
    tagsLabel: 'Теги',
    statusLabel: 'Статус'
  },
  // Notes view (NotesView.tsx). Chrome only — each entry's name/body and the
  // scratch text are author content and never routed here. The section keys
  // (characters/locations/world/timeline/scratch) map to the fixed Notes
  // categories in the data model, not to author-entered text.
  notes: {
    noStory: 'Нет открытой работы.',
    loading: 'Загрузка заметок…',
    loadFailed: 'Не удалось открыть заметки. Файл не изменён.',
    loadTooNew:
      'Заметки сохранены более новой версией приложения. Обновите приложение, чтобы их открыть.',
    saveFailed: 'Не удалось сохранить заметки. Не закрывайте приложение: правки пока только в памяти.',
    characters: 'Персонажи',
    locations: 'Локации',
    world: 'Мир',
    timeline: 'Хронология',
    scratch: 'Черновик',
    add: 'добавить',
    empty: 'Пока пусто.',
    unnamed: 'Без названия',
    namePlaceholder: 'Имя',
    titlePlaceholder: 'Название',
    bodyPlaceholder: 'Заметка',
    showMore: 'Показать всё',
    showLess: 'Свернуть',
    done: 'Готово',
    delete: 'Удалить',
    deleteConfirm: 'Нажмите ещё раз, чтобы удалить',
    edit: 'Изменить',
    picture: 'Картинка',
    seenIn: 'Встречается в главах',
    chapterList: 'гл. {list}',
    // Locations as postcards. The name stands on its own line under the greeting, so no
    // greeting may need it declined.
    turnOver: 'Перевернуть',
    senses: 'Звуки и запахи',
    greeting1: 'Привет отсюда',
    greeting2: 'На долгую память',
    greeting3: 'Жаль, что вас здесь нет',
    greeting4: 'С наилучшими пожеланиями',
    // World: the cabinet of curiosities and the plain list under it.
    cabinet: 'Кабинет редкостей',
    cabinetEmpty: 'На полках пока пусто. Добавьте предмет, который важен для истории.',
    owners: 'Через чьи руки прошёл',
    rules: 'Законы и обычаи',
    rulesEmpty: 'Здесь живут правила вашего мира: законы, обычаи, всё, что не поставить на полку.',
    moveToCabinet: 'Переложить на полку',
    moveToRules: 'Переложить в «Законы и обычаи»',
    // Timeline as threads: events are knots, characters are threads.
    timelineEmpty:
      'Событий пока нет. Добавьте первое и отметьте, кто в нём участвует: у каждого героя появится своя нить.',
    orderLabel: 'Порядок событий',
    asItHappened: 'Как было',
    asItIsTold: 'Как рассказано',
    when: 'Когда',
    participants: 'Кто участвует',
    noCharacters: 'Сначала добавьте героев на вкладке «Персонажи».',
    toldIn: 'В какой главе рассказано',
    moveEarlier: 'Раньше',
    moveLater: 'Позже',
    showThread: 'Показать нить',
    hideThread: 'Скрыть нить'
  },
  // Built-in note pictures (views/notes/icons.ts), keyed by icon id.
  noteIcons: {
    tower: 'Маяк',
    ferry: 'Паром',
    marsh: 'Болото',
    forest: 'Лес',
    mountains: 'Горы',
    town: 'Город',
    cottage: 'Домик',
    castle: 'Замок',
    bridge: 'Мост',
    library: 'Библиотека',
    tavern: 'Таверна',
    temple: 'Храм',
    cave: 'Пещера',
    cemetery: 'Кладбище',
    port: 'Порт',
    key: 'Ключ',
    lantern: 'Фонарь',
    compass: 'Компас',
    hourglass: 'Песочные часы',
    book: 'Книга',
    letter: 'Письмо',
    coin: 'Монеты',
    scroll: 'Карта',
    bottle: 'Корабль в бутылке',
    quill: 'Перо',
    mirror: 'Зеркало',
    dagger: 'Кинжал',
    ring: 'Кольцо',
    mask: 'Маска',
    goblet: 'Кубок'
  },
  // Statistics view (StatisticsView.tsx). Chrome only — chapter titles rendered
  // in the per-chapter list are author content and never routed here.
  statistics: {
    heading: 'Статистика',
    totalWords: 'всего слов',
    chaptersCount: 'глав',
    streakDays: 'дней подряд',
    byChapter: 'По главам'
  },
  // Version history view (VersionHistoryView.tsx). Chrome only — snapshot content
  // and the localized timestamps (via formatDateTime) are data, not routed here.
  versions: {
    noChapter: 'Нет открытой главы.',
    // Heading with snapshot count. `{count}` is a number (heading, not a count+noun phrase).
    heading: 'История версий · {count}',
    toEditor: 'к редактору',
    restore: 'восстановить',
    empty: 'Снимков пока нет.',
    selectPrompt: 'Выберите снимок слева для просмотра.'
  },
  // Search view (SearchView.tsx, M16 full-text search). Chrome only — the search
  // query and matched snippet text from author chapters are content, never here.
  search: {
    noStory: 'Нет открытой работы.',
    placeholder: 'Искать в работе…',
    find: 'Найти',
    searching: 'Поиск…',
    partialRead: 'Не удалось прочитать часть работы',
    // Failed-chapter suffix. `{count}` is a number (kept as "(chapters: N)" by design).
    partialReadChapters: ' (глав: {count})',
    empty: 'Ничего не найдено.'
  },
  // Export popover (ExportMenu.tsx). Chrome only — menu item labels, captions, and
  // the trigger accessible label. Formats (.docx/.md) are literal file extensions.
  exportMenu: {
    trigger: 'Экспорт',
    captionChapter: 'Экспорт главы',
    captionStory: 'Экспорт работы',
    chapterDocx: 'Глава → .docx',
    chapterMd: 'Глава → .md',
    storyDocx: 'Работа → .docx',
    storyMd: 'Работа → .md',
    compactDocx: '.docx',
    compactMd: '.md'
  },
  // Import preview/confirm dialog (ImportDialog.tsx). Chrome only — the imported
  // chapter titles rendered in the preview list are author content, not routed here.
  importDialog: {
    title: 'Импорт',
    modeSingle: 'Одним файлом → одна глава',
    modeSplit: 'Разбить по заголовкам на отдельные главы',
    // `{count}` is a number; `{chapters}` is the pluralized chapter noun.
    previewCount: 'Будет создано {count} {chapters}:',
    untitled: 'Без названия',
    splitWarning:
      'Импорт применяется по одной главе, поэтому если он прервётся на середине, уже созданные главы останутся.',
    lossyNotice: 'Часть форматирования могла не сохраниться при импорте.',
    cancel: 'Отмена',
    committing: 'Импорт…',
    commit: 'Импортировать'
  },
  // Library import dialog (ImportLibraryDialog.tsx, M31). Story titles and ids in the
  // rows are author content, not routed here. `{chapters}` / `{words}` arrive already
  // composed as "count + plural noun"; `{stories}` is the plural noun alone.
  importLibrary: {
    title: 'Импорт библиотеки',
    fromFile: 'Файл: {name}',
    legacyArchive: 'Архив из старой версии приложения (без описания формата).',
    summary: 'Новых: {new} · Конфликтов: {conflict} · Без изменений: {identical} · Повреждённых: {invalid}',
    ignored: 'Пропущено служебных файлов: {count} (корзина и прочее не импортируются).',
    statusNew: 'Новая',
    statusIdentical: 'Без изменений',
    statusConflict: 'Конфликт',
    statusInvalid: 'Повреждена',
    decisionImport: 'Импортировать',
    decisionSkip: 'Пропустить',
    decisionKeepBoth: 'Оставить обе',
    decisionReplace: 'Заменить',
    decisionLabel: 'Действие',
    incoming: 'В архиве',
    local: 'В библиотеке',
    sideMeta: '{chapters} · {words} · изменено {date}',
    unknownDate: 'неизвестно',
    replaceWarning: 'Текущая версия будет перемещена в корзину.',
    replaceLocalNewer: 'Ваша копия новее, чем в архиве.',
    missingChapter:
      'Глава «{id}» указана, но её файла нет — после импорта её можно будет восстановить из истории версий.',
    invalidMissingStoryJson: 'Нет файла story.json.',
    invalidBadStoryJson: 'Файл story.json повреждён.',
    invalidIdMismatch: 'Идентификатор в story.json не совпадает с папкой.',
    invalidStorySchemaTooNew: 'Работа сохранена более новой версией приложения.',
    invalidBadChapter: 'Одна из глав повреждена.',
    invalidChapterSchemaTooNew: 'Глава сохранена более новой версией приложения.',
    invalidBadNotes: 'Заметки повреждены.',
    invalidNotesSchemaTooNew: 'Заметки сохранены более новой версией приложения.',
    empty: 'В архиве нет ни одной работы.',
    cancel: 'Отмена',
    confirm: 'Импортировать',
    confirmWithReplace: 'Импортировать и переместить в корзину {count} {stories}',
    applying: 'Импорт…',
    resultTitle: 'Импорт завершён',
    resultTitlePartial: 'Импорт завершён с ошибками',
    resultCounts: 'Импортировано: {imported} · Пропущено: {skipped} · Ошибок: {failed}',
    // One line per failed story; `{reason}` below it is the data layer's technical
    // message, shown as-is in smaller muted text.
    resultFailedItem: 'Не удалось импортировать «{title}»',
    resultFailedDetail: 'Подробности: {reason}',
    close: 'Закрыть'
  },
  // Startup crash-recovery prompt (RecoveryDialog.tsx). Chrome only — chapter titles
  // are author content and fall back to chapterId, not routed here.
  recoveryDialog: {
    title: 'Восстановление',
    intro: 'Некоторые главы не удалось прочитать. Можно восстановить их из последнего снимка.',
    reasonMissing: 'файл отсутствует',
    reasonCorrupt: 'файл повреждён',
    restoreFailed: ' не удалось восстановить',
    restore: 'восстановить',
    noSnapshot: 'нет снимка',
    close: 'закрыть'
  },
  // Generic destructive-action confirm modal (ConfirmDialog.tsx). Defaults only —
  // callers pass their own title/message; these back the default button labels.
  confirmDialog: {
    confirm: 'Удалить',
    cancel: 'Отмена'
  },
  // Update-ready notice (UpdateNotice.tsx). `{version}` is the downloaded version.
  updateNotice: {
    ready: 'Обновление загружено (версия {version}). Перезапустите, чтобы установить.',
    restart: 'Перезапустить',
    later: 'Позже'
  },
  // Web/PWA service-worker update prompt (WebUpdateNotice.tsx). No version number: the
  // browser only signals that a newer build is waiting.
  webUpdate: {
    ready: 'Доступна новая версия',
    update: 'Обновить',
    later: 'Позже'
  },
  // Backup nudge shown in the library view on web when a backup is overdue (MP9).
  backup: {
    nudgeText: 'Давно не было резервной копии. Библиотека в браузере может быть удалена — сохраните копию.',
    nudgeAction: 'Сохранить резервную копию',
    dismiss: 'Позже',
    // Shown when the export itself failed or was refused (e.g. MC1's Android export
    // guard) — the point is to say plainly that nothing was saved, not to explain why.
    nudgeFailed: 'Резервная копия не сохранилась. Попробуйте ещё раз или сохраните копию из Настроек.'
  },
  // Where an export ended up. Its own namespace rather than `backup`: no backup surface will
  // ever render it (the MP9 nudge cannot appear on Android), and both of its consumers —
  // SettingsView's library-export note and the editor's ExportMenu — are export surfaces.
  // MC2, Android only: exports always land in one fixed folder and NOTHING ever cleans it
  // up, so the user has to be told where the files are in order to find, copy off, or
  // delete them. Gated on Platform.capabilities.exportsToDeviceFolder — on desktop the user
  // picked the folder herself and on web the browser did, so naming this folder there
  // would be plainly false.
  exportLocation: {
    savedTo: 'Сохранено в Документы / Scriptorium-Writer-exports'
  },
  // Full-screen permission gate shown before boot on Android (StorageAccessGate.tsx, MC3).
  // Android only: it renders only where Platform.storageAccess exists and reports the
  // permission withheld. Note it is the ONE surface that always speaks Russian in practice —
  // useT falls back to `ru` until settings load, and settings load inside the boot the gate
  // is holding back. Since Russian is the app's primary voice that is acceptable; the EN
  // copy below is what a user sees if she reaches the gate again after a language change.
  storageAccess: {
    title: 'Доступ к файлам',
    // Names the two things the permission actually buys, because both were measured to be
    // missing without it in MC2: uninstall survival and the USB round trip from the PC.
    why:
      'Scriptorium Writer хранит книги обычными файлами в папке «Документы / Scriptorium-Writer». ' +
      'Чтобы они пережили переустановку приложения и были видны с компьютера по USB, Android ' +
      'требует разрешение «Доступ ко всем файлам».',
    // The promise the gate exists to keep. Deliberately explains the failure it prevents:
    // the user is being asked for a large permission and deserves the real reason.
    untouched:
      'Без этого разрешения приложение не открывает и не изменяет библиотеку. Пустой список ' +
      'файлов невозможно отличить от библиотеки, которую не удалось прочитать, — а спутать их ' +
      'значит записать демо-историю поверх ваших рукописей.',
    grant: 'Разрешить',
    opening: 'Открываем настройки…',
    // Shown instead of the button when `request()` rejects: some OEM builds (Honor/EMUI, the
    // family the target tablet is from) resolve neither the per-app nor the global all-files
    // screen. A dead button is the one outcome the ticket forbids, so name the manual route.
    manual:
      'Не удалось открыть системный экран. Включите доступ вручную: Настройки → Приложения → ' +
      'Scriptorium Writer → Доступ ко всем файлам.',
    recheckHint: 'Вернитесь в приложение после того, как включите доступ, — оно проверит само.'
  },
  // Renderer-surfaced error messages (extended by later M26 tasks).
  errors: {
    exportLibraryFailedDisk:
      'Не удалось сохранить архив библиотеки. Проверьте место на диске и права доступа.',
    exportLibraryFailed: 'Не удалось экспортировать библиотеку.',
    // Shown instead of exportLibraryFailedDisk when the platform has no export
    // implementation at all (e.g. MC1's Android guard) — "check disk space" would be
    // wrong advice there, so this describes the situation, not a device.
    exportLibraryUnsupported:
      'Экспорт пока недоступен в этом приложении. Сохраните копию библиотеки через настольную версию или в браузере.',
    // ImportDialog commit failure (whole-file import could not complete).
    importFailed:
      'Не удалось импортировать файл целиком. Возможно, он повреждён или в неподдерживаемом формате; часть глав могла быть создана.',
    // M31 library import (SettingsView preview, ImportLibraryDialog apply), by AppError code.
    importLibraryInvalid: 'Это не архив библиотеки Scriptorium или он повреждён.',
    importLibraryUnsupportedVersion:
      'Архив создан более новой версией приложения. Сначала обновите приложение.',
    importLibraryTooLarge: 'Архив слишком большой для импорта.',
    importLibraryFailed: 'Не удалось импортировать библиотеку.',
    // The open chapter or the notes could not be saved, so nothing was imported.
    importLibraryUnsaved:
      'Не удалось сохранить открытую главу или заметки, поэтому импорт отменён. Сохраните их и попробуйте снова.',
    // useExport per-format failures. `{ext}` is the target file extension (.docx/.md).
    exportChapterFailed: 'Не удалось экспортировать главу в {ext}.',
    exportStoryFailed: 'Не удалось экспортировать работу в {ext}.',
    // app.tsx top-level boot / recovery fallbacks + fatal chrome.
    openLibraryFailed: 'Не удалось открыть библиотеку',
    openRecoveredChapterFailed: 'Не удалось открыть восстановлённую главу',
    // `{message}` is the surfaced AppError/Error message.
    fatalPrefix: 'Ошибка: {message}',
    booting: 'Загрузка…'
  }
} as const

/**
 * `ru` uses `as const`, so `typeof ru` pins every leaf to its exact string
 * literal. `en` must satisfy the *shape*, not those specific Russian literals,
 * so we deep-widen every leaf back to `string` while keeping the key structure.
 */
type DeepStringify<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepStringify<T[K]>
}

export type Dictionary = DeepStringify<typeof ru>

export const en: Dictionary = {
  nav: {
    sectionWork: 'WORK',
    sectionGeneral: 'GENERAL',
    editor: 'Editor',
    chapters: 'Chapters',
    story: 'About the work',
    versions: 'Version history',
    notes: 'Notes',
    search: 'Search',
    statistics: 'Statistics',
    library: 'Library',
    settings: 'Settings',
    bookTitle: 'My book',
    collapseSidebar: 'Collapse menu',
    expandSidebar: 'Show menu',
    exitFocus: 'Exit focus'
  },
  status: { draft: 'draft', in_progress: 'in progress', done: 'done' },
  plurals: {
    words: { one: 'word', few: 'words', many: 'words' },
    chapters: { one: 'chapter', few: 'chapters', many: 'chapters' },
    fixes: { one: 'fix', few: 'fixes', many: 'fixes' },
    storiesAcc: { one: 'story', few: 'stories', many: 'stories' }
  },
  settings: {
    title: 'Settings',
    loading: 'Loading settings…',
    language: 'Interface language',
    languageRu: 'Русский',
    languageEn: 'English',
    autosaveSec: 'Autosave, sec',
    spellLanguages: 'Spellcheck languages',
    webSpellcheckNote:
      "On tablets, spellcheck is handled by the device's own system — the available languages depend on your keyboard and Android settings, not on the app.",
    font: 'Font',
    fontSizePx: 'Font size, px',
    minimalFooter: 'Minimal footer',
    versionsPerChapter: 'Versions per chapter',
    libraryFolder: 'Library folder',
    reveal: 'reveal',
    // MC3, Android only — see the RU entry for why this replaces the raw path.
    libraryInDocuments: 'Documents / Scriptorium-Writer',
    exportLibrary: 'Export library',
    exporting: 'Exporting…',
    importLibrary: 'Import library…',
    importingLibrary: 'Reading archive…',
    librarySaved: 'Library saved:',
    storageHeading: 'Storage',
    storagePersisted: 'Your data is stored persistently on this device.',
    storageNotPersisted:
      'The browser may remove app data when storage is low. Back up your library regularly.',
    storageUsage: '{used} of {total} used'
  },
  library: {
    title: 'Library',
    createPlaceholder: 'Title of the new work',
    createButton: 'create',
    meta: '{chapters} · {words}',
    empty: 'No works yet. Create your first one.',
    deleteConfirmTitle: 'Delete work?',
    deleteConfirmMessage: '“{title}” will be moved to the trash.'
  },
  chapters: {
    noStory: 'No open work.',
    heading: 'Chapters · {count}',
    addChapter: 'chapter',
    import: 'Import…',
    open: 'open',
    exportChapter: 'Export chapter',
    untitled: 'Untitled',
    missingFile: 'Chapter file not found',
    deleteConfirmTitle: 'Delete chapter?',
    deleteConfirmMessage: '“{title}” will be moved to the trash.'
  },
  toolbar: {
    italic: 'Italic',
    bold: 'Bold',
    strike: 'Strikethrough',
    alignLeft: 'Align left',
    alignCenter: 'Align center',
    alignRight: 'Align right',
    undo: 'Undo',
    redo: 'Redo',
    redLine: 'First-line indent',
    footnote: 'Footnote',
    sceneDivider: 'Scene divider',
    cleanup: 'Clean up text: run-together commas, extra spaces, hyphen → em dash',
    cleanupEmpty: 'Nothing to clean',
    findReplace: 'Find and replace (Ctrl+F)'
  },
  editor: {
    emptyTitle: 'No open work.',
    emptyBefore: 'Create a new work in the ',
    emptyLink: 'Library',
    emptyAfter: ', then start writing.',
    versionHistory: 'Version history',
    focusMode: 'Focus mode',
    minimalFooter: 'Minimal footer',
    export: 'Export',
    saving: 'saving…',
    saveError: 'save error',
    savedAt: 'saved {time}',
    unsaved: 'not saved',
    editing: 'editing…',
    retry: 'retry',
    mdWarning: '⚠ .md copy not saved',
    selected: ' · selected {phrase}',
    save: 'Save',
    wandPreview: 'Text cleanup preview',
    wandFound: 'Found {label}',
    wandCancel: 'Cancel',
    wandCancelTitle: 'Cancel (Esc)',
    wandApply: 'Apply',
    wandApplyTitle: 'Apply (Enter)',
    footnotePlaceholder: 'Footnote text…',
    footnoteClose: 'Close',
    footnoteEmpty: '(empty footnote)'
  },
  findReplace: {
    dialogLabel: 'Find and replace',
    findPlaceholder: 'Find',
    replacePlaceholder: 'Replace with',
    caseSensitive: 'Match case',
    caseSensitiveLabel: 'Aa',
    wholeWord: 'Whole word',
    wholeWordLabel: '|Word|',
    prev: 'Previous (Shift+Enter / Shift+F3)',
    next: 'Next (Enter / F3)',
    replace: 'Replace',
    replaceAll: 'Replace all (Ctrl+Alt+Enter)',
    replaceAllButton: 'Replace all',
    close: 'Close (Esc)',
    noMatches: 'No matches',
    replacedN: 'Replaced: {count}',
    position: '{current} of {total}'
  },
  storyInfo: {
    noStory: 'No open work.',
    heading: 'About the work',
    titleLabel: 'Title',
    descriptionLabel: 'Description',
    tagsLabel: 'Tags',
    statusLabel: 'Status'
  },
  notes: {
    noStory: 'No open work.',
    loading: 'Loading notes…',
    loadFailed: 'Could not open the notes. The file was not changed.',
    loadTooNew: 'These notes were saved by a newer app version. Update the app to open them.',
    saveFailed: 'Could not save the notes. Keep the app open: your edits are only in memory.',
    characters: 'Characters',
    locations: 'Locations',
    world: 'World',
    timeline: 'Timeline',
    scratch: 'Scratch',
    add: 'add',
    empty: 'Nothing here yet.',
    unnamed: 'Untitled',
    namePlaceholder: 'Name',
    titlePlaceholder: 'Title',
    bodyPlaceholder: 'Note',
    showMore: 'Show more',
    showLess: 'Show less',
    done: 'Done',
    delete: 'Delete',
    deleteConfirm: 'Tap again to delete',
    edit: 'Edit',
    picture: 'Picture',
    seenIn: 'Seen in chapters',
    chapterList: 'ch. {list}',
    turnOver: 'Turn over',
    senses: 'Sounds and smells',
    greeting1: 'Greetings from',
    greeting2: 'A keepsake from',
    greeting3: 'Wish you were at',
    greeting4: 'With warm regards from',
    cabinet: 'Cabinet of curiosities',
    cabinetEmpty: 'The shelves are empty. Add an object that matters to the story.',
    owners: 'Passed through',
    rules: 'Laws and customs',
    rulesEmpty: 'The rules of your world live here: laws, customs, anything that fits no shelf.',
    moveToCabinet: 'Move to a shelf',
    moveToRules: 'Move to “Laws and customs”',
    timelineEmpty:
      'No events yet. Add the first one and mark who takes part: every character gets a thread.',
    orderLabel: 'Order of events',
    asItHappened: 'As it happened',
    asItIsTold: 'As it is told',
    when: 'When',
    participants: 'Who takes part',
    noCharacters: 'Add characters on the Characters tab first.',
    toldIn: 'Told in chapter',
    moveEarlier: 'Earlier',
    moveLater: 'Later',
    showThread: 'Show thread',
    hideThread: 'Hide thread'
  },
  noteIcons: {
    tower: 'Lighthouse',
    ferry: 'Ferry',
    marsh: 'Marsh',
    forest: 'Forest',
    mountains: 'Mountains',
    town: 'Town',
    cottage: 'Cottage',
    castle: 'Castle',
    bridge: 'Bridge',
    library: 'Library',
    tavern: 'Tavern',
    temple: 'Temple',
    cave: 'Cave',
    cemetery: 'Graveyard',
    port: 'Harbour',
    key: 'Key',
    lantern: 'Lantern',
    compass: 'Compass',
    hourglass: 'Hourglass',
    book: 'Book',
    letter: 'Letter',
    coin: 'Coins',
    scroll: 'Map',
    bottle: 'Ship in a bottle',
    quill: 'Quill',
    mirror: 'Mirror',
    dagger: 'Dagger',
    ring: 'Ring',
    mask: 'Mask',
    goblet: 'Goblet'
  },
  statistics: {
    heading: 'Statistics',
    totalWords: 'words total',
    chaptersCount: 'chapters',
    streakDays: 'days in a row',
    byChapter: 'By chapter'
  },
  versions: {
    noChapter: 'No open chapter.',
    heading: 'Version history · {count}',
    toEditor: 'to editor',
    restore: 'restore',
    empty: 'No snapshots yet.',
    selectPrompt: 'Select a snapshot on the left to preview.'
  },
  search: {
    noStory: 'No open work.',
    placeholder: 'Search the work…',
    find: 'Find',
    searching: 'Searching…',
    partialRead: 'Could not read part of the work',
    partialReadChapters: ' (chapters: {count})',
    empty: 'Nothing found.'
  },
  exportMenu: {
    trigger: 'Export',
    captionChapter: 'Export chapter',
    captionStory: 'Export work',
    chapterDocx: 'Chapter → .docx',
    chapterMd: 'Chapter → .md',
    storyDocx: 'Work → .docx',
    storyMd: 'Work → .md',
    compactDocx: '.docx',
    compactMd: '.md'
  },
  importDialog: {
    title: 'Import',
    modeSingle: 'One file → one chapter',
    modeSplit: 'Split by headings into separate chapters',
    previewCount: '{count} {chapters} will be created:',
    untitled: 'Untitled',
    splitWarning:
      'Import is applied one chapter at a time, so if it is interrupted midway, the chapters already created will remain.',
    lossyNotice: 'Some formatting may not have been preserved during import.',
    cancel: 'Cancel',
    committing: 'Importing…',
    commit: 'Import'
  },
  importLibrary: {
    title: 'Import library',
    fromFile: 'File: {name}',
    legacyArchive: 'Archive from an older app version (no format header).',
    summary: 'New: {new} · Conflicts: {conflict} · Identical: {identical} · Invalid: {invalid}',
    ignored: 'Skipped service files: {count} (trash and the like are not imported).',
    statusNew: 'New',
    statusIdentical: 'Identical',
    statusConflict: 'Conflict',
    statusInvalid: 'Invalid',
    decisionImport: 'Import',
    decisionSkip: 'Skip',
    decisionKeepBoth: 'Keep both',
    decisionReplace: 'Replace',
    decisionLabel: 'Action',
    incoming: 'In archive',
    local: 'In library',
    sideMeta: '{chapters} · {words} · changed {date}',
    unknownDate: 'unknown',
    replaceWarning: 'The current version will be moved to the trash.',
    replaceLocalNewer: 'Your copy is newer than the archived one.',
    missingChapter:
      'Chapter “{id}” is listed but its file is missing — after import you can restore it from version history.',
    invalidMissingStoryJson: 'story.json is missing.',
    invalidBadStoryJson: 'story.json is damaged.',
    invalidIdMismatch: 'The id in story.json does not match its folder.',
    invalidStorySchemaTooNew: 'Saved by a newer app version.',
    invalidBadChapter: 'One of the chapters is damaged.',
    invalidChapterSchemaTooNew: 'A chapter was saved by a newer app version.',
    invalidBadNotes: 'The notes are damaged.',
    invalidNotesSchemaTooNew: 'The notes were saved by a newer app version.',
    empty: 'The archive contains no stories.',
    cancel: 'Cancel',
    confirm: 'Import',
    confirmWithReplace: 'Import and move {count} {stories} to trash',
    applying: 'Importing…',
    resultTitle: 'Import finished',
    resultTitlePartial: 'Import finished with errors',
    resultCounts: 'Imported: {imported} · Skipped: {skipped} · Failed: {failed}',
    resultFailedItem: 'Could not import “{title}”',
    resultFailedDetail: 'Details: {reason}',
    close: 'Close'
  },
  recoveryDialog: {
    title: 'Recovery',
    intro: 'Some chapters could not be read. You can restore them from the latest snapshot.',
    reasonMissing: 'file is missing',
    reasonCorrupt: 'file is corrupted',
    restoreFailed: ' could not restore',
    restore: 'restore',
    noSnapshot: 'no snapshot',
    close: 'close'
  },
  confirmDialog: {
    confirm: 'Delete',
    cancel: 'Cancel'
  },
  updateNotice: {
    ready: 'Update downloaded (version {version}). Restart to install.',
    restart: 'Restart',
    later: 'Later'
  },
  webUpdate: {
    ready: 'A new version is available',
    update: 'Update',
    later: 'Later'
  },
  // Backup nudge shown in the library view on web when a backup is overdue (MP9).
  backup: {
    nudgeText: 'No recent backup. Your in-browser library can be cleared — save a copy.',
    nudgeAction: 'Save a backup',
    dismiss: 'Later',
    // Shown when the export itself failed or was refused (e.g. MC1's Android export
    // guard) — the point is to say plainly that nothing was saved, not to explain why.
    nudgeFailed: 'The backup did not save. Try again, or save a copy from Settings.'
  },
  // MC2, Android only — see the RU entry for why this is gated rather than always shown.
  exportLocation: {
    savedTo: 'Saved to Documents / Scriptorium-Writer-exports'
  },
  // MC3, Android only — see the RU entry for why this section is effectively RU-first.
  storageAccess: {
    title: 'File access',
    why:
      'Scriptorium Writer keeps your books as ordinary files in Documents / Scriptorium-Writer. ' +
      'For them to survive reinstalling the app and to be visible from a computer over USB, ' +
      'Android requires the "All files access" permission.',
    untouched:
      'Without it the app will not open or change your library. An empty file list is ' +
      'indistinguishable from a library it failed to read — and confusing the two means ' +
      'writing a demo story on top of your manuscripts.',
    grant: 'Allow',
    opening: 'Opening Settings…',
    manual:
      'The system screen could not be opened. Turn the access on by hand: Settings → Apps → ' +
      'Scriptorium Writer → All files access.',
    recheckHint: 'Come back to the app once access is on — it re-checks by itself.'
  },
  errors: {
    exportLibraryFailedDisk:
      'Could not save the library archive. Check available disk space and permissions.',
    exportLibraryFailed: 'Could not export the library.',
    // Shown instead of exportLibraryFailedDisk when the platform has no export
    // implementation at all (e.g. MC1's Android guard) — "check disk space" would be
    // wrong advice there, so this describes the situation, not a device.
    exportLibraryUnsupported:
      'Exporting is not available in this app yet. Save a copy of your library from the desktop app or in a browser instead.',
    importFailed:
      'Could not import the whole file. It may be corrupted or in an unsupported format; some chapters may have been created.',
    importLibraryInvalid: 'This is not a Scriptorium library archive, or it is damaged.',
    importLibraryUnsupportedVersion: 'The archive was made by a newer app version. Update the app first.',
    importLibraryTooLarge: 'The archive is too large to import.',
    importLibraryFailed: 'Could not import the library.',
    importLibraryUnsaved:
      'The open chapter or the notes could not be saved, so the import was canceled. Save them and try again.',
    exportChapterFailed: 'Could not export the chapter to {ext}.',
    exportStoryFailed: 'Could not export the work to {ext}.',
    openLibraryFailed: 'Could not open the library',
    openRecoveredChapterFailed: 'Could not open the recovered chapter',
    fatalPrefix: 'Error: {message}',
    booting: 'Loading…'
  }
}

/**
 * Minimal `{token}` interpolation. No plural rules, no ICU: pluralization is
 * handled separately by `plural()` (src/renderer/i18n/plural.ts), whose composed
 * phrases are passed in here as ordinary tokens.
 */
export function format(str: string, params: Record<string, string>): string {
  return str.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? params[key] : match
  )
}
