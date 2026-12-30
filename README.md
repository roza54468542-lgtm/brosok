# Бросок судьбы

Настольная ролевая игра по правилам 5-й редакции с ИИ-мастером. Обычный сайт без сборки.

## Запуск для друзей
1. **GitHub.** Залей все файлы в репозиторий, затем Settings → Pages → Branch: main.
2. **Firebase.** Новый проект → Authentication → включи Anonymous. Realtime Database → создай базу → вкладка Rules → вставь `database-rules.json`.
3. **config.js.** Project settings → Your apps → Web → скопируй настройки в `window.FIREBASE`. Поле `databaseURL` обязательно.
4. **Gemini.** Ведущий вставляет свой ключ в настройках игры. В файлы ключ не клади.

## Файлы
- `js/data.js` расы, классы, заклинания, монстры, вещи
- `js/rules.js` расчёты героя, `js/combat.js` бой
- `js/engine.js` ход игры, `js/dm.js` подсказки и нейронка, `js/story.js` готовая история без нейронки
- `js/net.js` комнаты, `js/ui.js` экраны, `js/art.js` рисунки, `js/audio.js` звук и голос

Правила: System Reference Document 5.1, Wizards of the Coast LLC, CC BY 4.0. Значки: game-icons.net, CC BY 3.0.
