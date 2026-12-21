# Клининг Сервис — Android приложение (APK)

Нативное Android-приложение (WebView-обёртка), которое загружает frontend приложение из встроенных ассетов. Выглядит и работает как обычное мобильное приложение — без браузерной строки, офлайн.

## Как получить APK

### Вариант 1 — GitHub Actions (автоматически, рекомендуется)
1. Откройте репозиторий → вкладка **Actions** → последний запуск **"Build APK"**.
2. Внизу артефакт **`cleaning-agency-apk`** → скачайте.
3. Распакуйте и установите `app-debug.apk` на Android-телефон (7.0+).

Также при сборке создаётся **Release** с готовым APK (`КлинингАгентство.apk`) — это самая простая ссылка для скачивания на телефон.

### Вариант 2 — Собрать локально (нужен Android SDK)
```bash
cd android-app
gradle wrapper --gradle-version 8.7   # при необходимости
./gradlew assembleDebug
```
APK: `android-app/app/build/outputs/apk/debug/app-debug.apk`

## Установка на телефон
1. Скачайте `.apk` на телефон (или через ссылку из Release на GitHub).
2. Откройте файл — Android спросит разрешение на установку из неизвестных источников.
3. Разрешите → «Установить».
4. Иконка **«Клининг Сервис»** появится в меню приложений.

> Приложение работает **офлайн** — данные (тарифы, заказы) хранятся локально на устройстве. Вход: **admin / admin123**.

## Демонстрация
Покажите на защите как обычное приложение: открыть иконку → вход → тарифы → заказ → заказы → отчёты. Никакого браузера.

## Файлы
```
android-app/
  build.gradle / settings.gradle / gradle.properties  — Gradle-конфигурация
  gradle/wrapper/gradle-wrapper.properties            — версия Gradle 8.7
  app/build.gradle                                    — модуль приложения
  app/src/main/AndroidManifest.xml
  app/src/main/java/ru/hansolodartvaiderson/cleaningagency/MainActivity.java  — WebView
  app/src/main/res/                                   — иконки, тема, строки
  app/src/main/assets/www/                            — frontend приложения (встроен)
```