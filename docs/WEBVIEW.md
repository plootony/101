# Встраивание фронтенда в Android WebView

Документ для команды, которая делает нативную оболочку (APK). Наша сторона — веб-фронтенд; упаковка, установка и всё нативное — на стороне оболочки.

## 1. Что мы поставляем

- Статическую сборку из папки `dist/`: `index.html`, папку `assets/`, `favicon.svg` и `robots.txt`. Сервер для неё не нужен. Рабочая сборка (с бэкендом) — `yarn build`; демо-сборка без бэкенда, с панелью сценариев — `yarn build:demo`.
- Все пути внутри сборки **относительные** (`base: './'`), поэтому сборку можно открыть из любого каталога или с любого адреса.
- Навигация внутри приложения идёт через hash (`#/start`, `#/registry`), так что сервер или загрузчик ресурсов не должен ничего перенаправлять.
- Размер сборки — около 0,9 МБ (из них ~86 КБ — шлем на стартовом экране). Шрифт Inter лежит внутри: только кириллица и латиница, только WOFF2.

## 2. Как открывать сборку

**Рекомендуется:** положить `dist/` в ресурсы APK и отдавать через [`WebViewAssetLoader`](https://developer.android.com/reference/androidx/webkit/WebViewAssetLoader) с адреса `https://appassets.androidplatform.net/…`. Так у страницы будет нормальный HTTPS-адрес: ES-модули загрузятся, а `localStorage` будет работать.

Можно и загружать страницу с сервера по HTTPS. Тогда обновления не требуют выпуска нового APK, но без сети приложение не откроется.

**Не используйте `file://`:** WebView не загрузит из него JS-модули (`<script type="module">`).

## 3. Требования к WebView

| Требование | Зачем |
|---|---|
| Android System WebView / Chromium **110+** (на Android 14 — с запасом) | Сборка нацелена на Chromium 110: используются `:has()`, `inert`, `dvh`, ES2022 |
| `settings.javaScriptEnabled = true` | Приложение на Vue |
| `settings.domStorageEnabled = true` | `localStorage`: мелкие настройки страницы. `sessionStorage`: флаг перезагрузки при сбое загрузки (раздел 7) |
| `settings.textZoom = 100` | **Обязательно.** Иначе системный «размер шрифта» Android увеличит текст и сломает вёрстку: макет рассчитан на точные пиксели и масштабируется целиком |
| `settings.setSupportZoom(false)` | Масштабирование жестом не нужно, приложение масштабируется само |
| Разрешение `INTERNET` | Данные и карты загружаются из сети (раздел 6) |
| Cookie сессии для запросов страницы: `CookieManager.setAcceptCookie(true)`, а если страница и API на разных доменах — ещё `setAcceptThirdPartyCookies(webView, true)` | Вход делает оболочка, страница ходит к API с cookie сайта (раздел 5, «Вход и выход»). Без cookie каждый запрос ответит `401` |
| Разрешение `ACCESS_NETWORK_STATE` | **Обязательно.** Без него WebView не следит за сетью: `navigator.onLine` всегда `true`, событий `online`/`offline` нет. Тогда не появится плашка «Нет сети» на карточке выезда, а карта не догрузится, когда связь вернётся |
| `windowSoftInputMode="adjustPan"` у Activity | Экранная клавиатура перекрывает низ экрана, а не уменьшает WebView. Приложение переживёт и `adjustResize` (масштаб при открытой клавиатуре не меняется), но `adjustPan` надёжнее |
| Не включать затемнение страниц (`setAlgorithmicDarkeningAllowed(true)`, `forceDark`) | Тёмной темы нет: затемнение перекрасит цвета и сломает контраст. Страница сама запрещает его (`color-scheme: only light`), но лучше не включать |
| Обработчик `onRenderProcessGone` | **Обязательно.** Если Android выгрузит движок страницы (обычно из-за нехватки памяти), без обработчика падает всё приложение (пример ниже) |
| Открытие `tel:`-ссылок в номеронабирателе | «Позвонить заявителю» (раздел 5, «Звонки») |
| Перехват `/_native/route?lat=…&lon=…` и выбор навигатора | «Построить маршрут…» (раздел 5, «Маршруты») |

## 4. Экран

- **Ориентация — только альбомная.** Её фиксирует оболочка: `android:screenOrientation="sensorLandscape"` у Activity (допускается поворот на 180°). Если всё же окажется портрет, приложение покажет заглушку «Поверните планшет горизонтально».
- **Полноэкранный режим** (скрыть статус-бар и панель навигации) — тоже на стороне оболочки, если он нужен.
- **Экранная клавиатура.** Поля ввода — только поиск в реестрах (вверху экрана). Рекомендуется `adjustPan`. Если WebView всё же уменьшается под клавиатуру (`adjustResize`), приложение не пересчитывает масштаб, а сдвигает экран так, чтобы поле ввода было над клавиатурой. Кнопка «Найти» на клавиатуре запускает поиск и закрывает клавиатуру.
- Подгонять размер не нужно: приложение само масштабирует макет 1280×(720…820) под любой альбомный экран. Целевой экран — MIG A87, 1340×800.

## 5. Мост JS ↔ оболочка: `window.System101`

После загрузки приложение публикует объект `window.System101` и отправляет на `window` событие `system101:ready` (в `detail.version` — номер версии контракта). Если приложение не запустилось, моста нет, а на экране — «Не удалось запустить приложение» с кнопкой «Перезапустить» (раздел «Журнал ошибок»); пример ниже этот случай обрабатывает (`: false`).

```ts
interface System101Bridge {
  readonly version: number; // версия контракта, сейчас 1
  back(): boolean;          // системная «Назад»
}
```

### `back(): boolean` — системная кнопка «Назад»

Оболочка вызывает этот метод на каждое нажатие системной «Назад» и на жест «Назад».
- **`true`** — веб-приложение обработало нажатие: закрыло верхний слой (окно, карту, меню, фильтр, панель записи, выбранный водоисточник) или, если слоёв нет, вернулось в прошлый раздел — на прошлую вкладку или с журнала выезда на карточку.
- **`false`** — обрабатывать нечего: стартовый экран или первый раздел после входа без открытых слоёв. Оболочка решает сама, рекомендуется свернуть приложение (`moveTaskToBack(true)`).

Веб-приложение **никогда не выходит из сессии по «Назад»**: выйти можно только через меню пользователя. Так случайное нажатие на выезде не выкидывает на экран входа.

**Оболочка на Capacitor.** Достаточно добавить в APK плагин App: `npm i @capacitor/app`, затем `npx cap sync android` и пересобрать. Веб-приложение само подписывается на его событие `backButton`, вызывает `back()`, а при `false` сворачивает приложение через `App.minimizeApp()` (`src/services/hostBridge.ts`). Писать свой обработчик «Назад» в `MainActivity` тогда не нужно и нельзя: иначе нажатие обработается дважды. Без плагина App Capacitor страницу не спрашивает, Android закрывает активность, и при следующем открытии страница загружается заново: так ведёт себя текущий APK `ru.sitesoft.ssptest`.

Разделы и открытые слои лежат в истории WebView (`history.pushState`), поэтому `webView.goBack()` ведёт себя так же, как `back()`. Оболочка на Capacitor без своего обработчика `backButton` делает именно `goBack()`, и переходы по разделам работают и так. Но рекомендуется вызывать `back()`, как в примере ниже, по двум причинам:
- **Свернуть, а не перезагрузить.** В первом разделе `goBack()` уходит в записи, оставшиеся от прошлых загрузок страницы или от страниц входа: страница перезагрузится или откроется Госуслуги. `back()` в этом случае вернёт `false`, и оболочка свернёт приложение.
- **Чистая история.** Если оболочка перезагружает страницу (например, при возврате из фона), после загрузки стоит вызывать `webView.clearHistory()`: так история не копит записи старых загрузок.

### Пример оболочки (Kotlin, AndroidX)

```kotlin
// build.gradle: implementation("androidx.webkit:webkit:<актуальная>")
// Сборку dist/ кладём в app/src/main/assets/web/

/** Что открывается внутри WebView: сама сборка и бэкенд (хост уточнить у бэкенда). */
private fun isInAppHost(host: String?) = host != null && (
  host == "appassets.androidplatform.net" ||
  host == BACKEND_HOST
)

class MainActivity : AppCompatActivity() {
  private lateinit var webView: WebView

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    createWebView()

    // Системная «Назад» → веб-приложение; если оно не обработало — сворачиваем.
    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        webView.evaluateJavascript("window.System101 ? window.System101.back() : false") { result ->
          if (result != "true") moveTaskToBack(true)
        }
      }
    })
  }

  private fun createWebView() {
    webView = WebView(this)
    setContentView(webView)

    webView.settings.apply {
      javaScriptEnabled = true
      domStorageEnabled = true
      textZoom = 100
      setSupportZoom(false)
    }

    val assetLoader = WebViewAssetLoader.Builder()
      .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
      .build()
    webView.webViewClient = object : WebViewClientCompat() {
      override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
        assetLoader.shouldInterceptRequest(request.url)

      // Внутри WebView — только сборка и бэкенд. Иначе внешняя ссылка (атрибуция карты)
      // откроется вместо приложения, а «Назад» на ней свернёт приложение.
      override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val url = request.url
        when (url.path) { // раздел 5: «Маршруты», «Вход и выход»
          "/_native/route" -> { openRoute(url); return true }
          "/_native/login" -> { showLogin(); return true }
          "/_native/logout" -> { logout(); return true }
        }
        return when (url.scheme) {
          "tel" -> { openDialer(url); true } // раздел «Звонки»
          "http", "https" -> if (isInAppHost(url.host)) false else { openExternal(url); true }
          else -> true // прочие схемы WebView не откроет — остаёмся на странице
        }
      }

      // Android выгрузил движок страницы (обычно — нехватка памяти). Без этого обработчика падает
      // всё приложение; так — пересоздаём WebView, сессия восстановится из localStorage.
      override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
        (view.parent as? ViewGroup)?.removeView(view)
        view.destroy()
        createWebView()
        return true
      }
    }
    // webChromeClient для журнала ошибок (раздел «Журнал ошибок») — тоже здесь.
    webView.loadUrl("https://appassets.androidplatform.net/assets/web/index.html")
  }

  /** Внешние сайты — в браузере устройства. */
  private fun openExternal(url: Uri) {
    try { startActivity(Intent(Intent.ACTION_VIEW, url)) } catch (e: ActivityNotFoundException) { }
  }
}
```

В `AndroidManifest.xml`:
- у этой Activity — `android:screenOrientation="sensorLandscape"`, `android:configChanges="orientation|screenSize|screenLayout|keyboardHidden"` (чтобы WebView не пересоздавался при повороте на 180°) и `android:windowSoftInputMode="adjustPan"`;
- разрешения `android.permission.INTERNET` и `android.permission.ACCESS_NETWORK_STATE`.

### Маршруты: выбор навигатора

Маршрут приложение не строит и навигатор не выбирает. Кнопки «Построить маршрут до происшествия», «Маршрут до водоисточника» и «Построить маршрут до водоисточника» переходят по адресу

```
/_native/route?lat=<широта>&lon=<долгота>
```

Путь относительный: в APK на Capacitor он ведёт на хост страницы, в сборке из ресурсов APK — на `appassets.androidplatform.net`. Оболочка перехватывает такой переход в `shouldOverrideUrlLoading` (по пути, раньше проверки хоста), возвращает `true` и показывает пользователю выбор навигатора: Яндекс Навигатор, 2ГИС, Яндекс Карты и т. п. Маршрут строится от текущего местоположения устройства, начальную точку приложение не передаёт. Если не перехватить, WebView уйдёт со страницы приложения на несуществующий адрес.

В обычном браузере (не в оболочке) перехватывать некому, поэтому приложение открывает маршрут в Яндекс Картах в новой вкладке (`src/services/navigator.ts`). Оболочку приложение узнаёт по `window.Capacitor.isNativePlatform()` или по хосту `appassets.androidplatform.net`.

```kotlin
// вызывается из shouldOverrideUrlLoading (пример выше)
private fun openRoute(url: Uri) {
  val lat = url.getQueryParameter("lat") ?: return
  val lon = url.getQueryParameter("lon") ?: return
  // geo: понимают все навигаторы; Android сам покажет выбор приложения.
  val intent = Intent(Intent.ACTION_VIEW, Uri.parse("geo:$lat,$lon?q=$lat,$lon"))
  try {
    startActivity(Intent.createChooser(intent, "Построить маршрут"))
  } catch (e: ActivityNotFoundException) {
    // Навигаторов нет — веб-карты в браузере.
    openExternal(Uri.parse("https://yandex.ru/maps/?rtext=~$lat,$lon&rtt=auto"))
  }
}
```

Если нужен сразу маршрут, а не точка на карте, оболочка может собрать свой список с deeplink каждого навигатора (например, `yandexnavi://build_route_on_map?lat_to=…&lon_to=…`, `dgis://2gis.ru/routeSearch/rsType/car/to/<долгота>,<широта>`). На Android 11+ для проверки установленных навигаторов нужен `<queries>` с их пакетами или с `<intent>` для схемы `geo`.

### Звонки: `tel:`-ссылки

Кнопка «Позвонить заявителю» на карточке выезда — обычная ссылка `<a href="tel:89202049485">` (сам номер рядом — просто текст). Сам WebView схему `tel:` не обрабатывает (покажет ошибку `ERR_UNKNOWN_URL_SCHEME`), поэтому оболочка перехватывает такие переходы в `shouldOverrideUrlLoading` и открывает номеронабиратель через `Intent.ACTION_DIAL`. `ACTION_DIAL` только подставляет номер — звонок подтверждает пользователь, разрешение `CALL_PHONE` не нужно.

```kotlin
// вызывается из shouldOverrideUrlLoading (пример выше)
private fun openDialer(url: Uri) {
  try {
    startActivity(Intent(Intent.ACTION_DIAL, url))
  } catch (e: ActivityNotFoundException) {
    // На планшете без телефонии номеронабирателя может не быть.
    Toast.makeText(this, "Нет приложения для звонков", Toast.LENGTH_SHORT).show()
  }
}
```

На Android 11+ для `resolveActivity`/проверки наличия номеронабирателя нужен `<queries>` с `<intent><action android:name="android.intent.action.DIAL" /></intent>` в манифесте; с `try/catch`, как выше, он не обязателен.

### Вложения: скачивание файлов

Файлы во вкладке «Вложения» карточки объекта — ссылки с атрибутом `download`. WebView сам ничего не скачивает, поэтому оболочке нужен `DownloadListener`: передать файл в `DownloadManager` или открыть его через `Intent.ACTION_VIEW`. Без обработчика касание файла ничего не делает.

Токена сессии у оболочки нет (мост его не отдаёт), поэтому файлы должны быть доступны по своему адресу без заголовка `Authorization` — например, подписанной ссылкой — и приходить с `Content-Disposition: attachment` (`docs/API.md`, «Реестр объектов защиты»). Атрибут `download` браузер учитывает только для адресов того же хоста: без `Content-Disposition` файл с другого хоста откроется в самом WebView поверх приложения.

```kotlin
webView.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
  val request = DownloadManager.Request(Uri.parse(url))
    .setMimeType(mimeType)
    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
    .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, URLUtil.guessFileName(url, contentDisposition, mimeType))
  getSystemService(DownloadManager::class.java).enqueue(request)
}
```

### Развитие контракта

Сейчас мост минимальный. Когда оболочка возьмёт на себя нативные функции (push-тревоги, удержание экрана, камера), методы добавляются в `System101`: веб-приложение будет вызывать оболочку через `@JavascriptInterface`, а оболочка — веб через `evaluateJavascript`. При несовместимых изменениях растёт `version`. Код моста на нашей стороне — `src/services/hostBridge.ts`.

### Вход и выход

Своего входа у страницы нет. Оболочка логинится на сайт (бэкенд), получает cookie сессии и открывает приложение; страница ходит к API с этой cookie (`docs/API.md`, «Вход и сессия»). Cookie должна быть видна запросам страницы — см. требование про `CookieManager` (раздел 3).

Пока страница проверяет сессию (`GET /me`), видна заставка: логотип и «Загрузка…», без сети — «Нет связи» с повтором. Дальше:
- **Сессия есть** — сразу рабочий экран.
- **Сессии нет или она истекла** (`401` при запуске или на любом запросе) — страница показывает «Нет доступа» / «Сессия завершена» и переходит на `/_native/login`. Оболочка перехватывает переход, показывает свой вход и после входа **перезагружает страницу** (`webView.reload()`): она снова проверит сессию.
- **«Выйти» в меню пользователя** — переход на `/_native/logout`. Оболочка завершает сессию на сайте, удаляет cookie (`CookieManager.removeAllCookies`) и показывает свой вход; после входа так же перезагружает страницу.

Перехват — в `shouldOverrideUrlLoading`, как маршрут (пример выше). Если не перехватить, WebView уйдёт со страницы приложения на несуществующий адрес. В обычном браузере (демо) страница никуда не переходит и только показывает заставку с сообщением.

### Внешние ссылки

В приложении есть внешняя ссылка с `target="_blank"`: атрибуция OpenStreetMap на карте. WebView без `setSupportMultipleWindows(true)` открывает такие ссылки **в том же окне**: страница приложения пропадает, моста на чужой странице нет, и «Назад» сворачивает приложение — вернуться можно только перезапуском. Поэтому все `http(s)`-адреса, кроме сборки и бэкенда, оболочка открывает во внешнем браузере (`isInAppHost` и `openExternal` в примере выше).

### Журнал ошибок

Веб-приложение пишет ошибки в консоль (`console.error`) с префиксом `[Система-101] <контекст>`: ошибки Vue, необработанные исключения и промисы, сбой загрузки части приложения, сбой запуска (`src/services/errors.ts`). Чтобы видеть их на планшетах, пробросьте консоль в logcat:

```kotlin
webView.webChromeClient = object : WebChromeClient() {
  override fun onConsoleMessage(m: ConsoleMessage): Boolean {
    val level = if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.ERROR else Log.DEBUG
    Log.println(level, "System101", "${m.message()} @${m.sourceId()}:${m.lineNumber()}")
    return true
  }
}
```

В отладочной сборке оболочки — `WebView.setWebContentsDebuggingEnabled(true)` для `chrome://inspect`; в релизной отладку не включайте.

## 6. Сетевые обращения

Если в оболочке есть белый список адресов или CSP, разрешите:

| Адрес | Для чего | Когда |
|---|---|---|
| `https://tile.openstreetmap.org` | Тайлы карт | Всегда |
| Адрес бэкенда (`VITE_API_URL`) | Данные (`docs/API.md`). Если страница не на домене бэкенда — абсолютный `https://…`, бэкенд разрешает CORS с cookie для адреса страницы (`docs/API.md`, «Вход и сессия») | Рабочая сборка (`yarn build`) |

## 7. Обновление

Новая версия фронтенда — это новая папка `dist/`, которая целиком заменяет старую в ресурсах APK (или на сервере). Имена файлов в `assets/` содержат хеш содержимого, а у `index.html` хеша нет: при загрузке с сервера отдавайте его с `Cache-Control: no-cache`. Если после обновления часть приложения (карта, демо-панель) не загрузится, страница один раз за сеанс перезагрузится сама; повторный сбой только пишется в журнал (раздел «Журнал ошибок»).
