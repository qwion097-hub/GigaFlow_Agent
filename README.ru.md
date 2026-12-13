# GigaFlow

Персональный помощник в Telegram на Node 24 с памятью, аудитом документов и Mini App. Работает на сервисах Сбера: GigaChat 2, SaluteSpeech, AI Studio, Kandinsky, навык Салют.

Сайт: https://timurthenix-glitch.github.io/GigaFlow_Agent/ (RU/EN, 72 страницы документации).

## Запуск

Выполните `npm ci`, скопируйте .env.example в .env. В TELEGRAM_BOT_TOKEN укажите токен тестового бота BotFather, в BOT_USERNAME его имя без @. Для GIGACHAT_AUTH_KEY и SALUTE_AUTH_KEY нужны отдельные ключи авторизации Base64 из кабинета разработчика Сбера. Выберите scope для своего тарифа. При необходимости задайте NODE_EXTRA_CA_CERTS как абсолютный путь к доверенному PEM.

```sh
npm run build   # typecheck + сборка лендинга
npm test        # smoke-тесты на имитации API
npm start       # long polling
npm run site    # генерация сайта в site/dist
```

Без ключей Сбера бот работает в локальном демо на вымышленном профиле. С ключами — полный сценарий: /demo, голосовые, чеки, /audit, /clip, /deep, /draw, /app, /usage, /admin.

## Деплой

Один VPS: /opt/gigaflow, пользователь gigaflow, `deploy/gigaflow.service` в /etc/systemd/system, `sudo systemctl enable --now gigaflow`. Long polling — домен и webhook не нужны.

## Документация и сообщество

- Документация: раздел Docs на сайте (установка, конфигурация, память, безопасность).
- Решения: docs/adr — восемь коротких записей «контекст/решение/следствия».
- Техдолг: docs/tech-debt.md — публичные обязательства до паритета с эталоном.

Взяты модули разбора карточек и проверки личных чатов из [smixs/iva-agent](https://github.com/smixs/iva-agent) (MIT, см. LICENSE). Запросы, файлы и контекст памяти передаются сервисам Сбера — используйте вымышленные данные.
