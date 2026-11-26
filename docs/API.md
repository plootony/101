# API бэкенда: контракт фронтенда

Документ для команды бэкенда. Фронтенд уже работает по этому контракту. Источник данных выбирается при сборке: рабочая сборка (`yarn build`) ходит в бэкенд через HTTP-клиент (`src/api/httpApi.ts`), dev-сервер и демо-сборка (`yarn build:demo`) — в демо-источник (`src/demo/server.ts`) с тем же контрактом. Типы ответов — `src/api/types.ts`, они и есть схема.

## Общие правила

- **Базовый адрес** — переменная сборки `VITE_API_URL` (по умолчанию `/api`, то есть тот же хост, что у страницы). В APK сборка открывается с `https://appassets.androidplatform.net` (`docs/WEBVIEW.md`), поэтому для него нужен абсолютный адрес `https://…`, а бэкенд должен разрешать CORS для этого источника (запросы идут с заголовком `Authorization`, браузер шлёт preflight `OPTIONS`). Источник данных в `yarn build` — `api` по умолчанию.
- **Формат** — JSON, кодировка UTF-8, имена полей в camelCase.
- **Дата и время** — строки ISO 8601 со смещением: `2026-03-25T12:34:00+03:00`. На экран фронт выводит их по московскому времени.
- **Неизвестное значение** — `null` (на экране «–»). Пустую строку и «–» вместо `null` не присылать.
- **Да/нет** — `boolean`, а не строки «Да»/«Нет».
- **Координаты** — `[широта, долгота]`.
- **Авторизация** — cookie сессии, которую получает оболочка APK при входе; фронт отправляет её с каждым запросом (`credentials: 'include'`). Ответ `401` на любой запрос означает, что сессии нет или она истекла: фронт показывает заставку «Сессия завершена» и просит оболочку войти заново («Вход и сессия» ниже).
- **Ошибки** — код HTTP и тело `{ "message": "текст для пользователя", "code": "МАШИННЫЙ_КОД" }`. `message` фронт показывает на стартовом экране (ошибка входа или запуска); в разделах — общий текст «Не удалось загрузить данные.» или «Нет связи с сервером». `code` пока не используется. Тело не в JSON — «Ошибка сервера (N)». Запросы данных с ошибкой `5xx` и сетевыми ошибками фронт повторяет до двух раз, `4xx` не повторяет; `/me` и `/me/state` при запуске и входе не повторяются.
- **Тайм-аут** — фронт ждёт ответа 15 с.
- **Списки со страницами** — параметры `page` (с 1) и `pageSize`, ответ:

  ```json
  { "items": [], "total": 37, "page": 1, "pageSize": 50 }
  ```

  Фильтры, поиск и сортировка выполняются **на сервере**. Реестры догружают следующую страницу при прокрутке (по 50 записей). Вкладки карточки объекта (`contacts`, `people-checks`, `fires`) листаются страницами, `pageSize` выбирает пользователь: 10, 25 или 50.
- **Пустые параметры** — пустой фильтр (`null`, пустая строка) фронт не передаёт вовсе. Булевы значения уходят строками `true` / `false`, `search` обрезан по краям.

## Вход и сессия

Входит не фронтенд, а оболочка APK: она логинится на сайт (бэкенд), получает cookie сессии и открывает приложение. Фронтенд своих форм и токенов не имеет: все запросы идут с этой cookie (`fetch(…, { credentials: 'include' })`, `src/api/http.ts`).

| Метод | Адрес | Что делает |
|---|---|---|
| GET | `/me` | Текущий пользователь → `CurrentUser`. `401` — сессии нет или cookie истекла |
| GET | `/me/state` | Режим работы → `SessionState` |

При запуске фронт проверяет сессию (`GET /me`). `401` при запуске или на любом запросе — фронт показывает заставку «Нет доступа» / «Сессия завершена» и просит оболочку войти заново (переход на `/_native/login`, `docs/WEBVIEW.md`). «Выйти» в меню — переход на `/_native/logout`: выход тоже делает оболочка.

Требования к бэкенду, если страница открыта не с его домена (сейчас — `101-pumo.vercel.app`): CORS с `Access-Control-Allow-Credentials: true` и точным `Access-Control-Allow-Origin` (не `*`), cookie сессии — `SameSite=None; Secure`. Если страница и API на одном домене, ничего этого не нужно.

`CurrentUser`: `id`, `shortName` («Иванов П.А.»), `unit`: `{ id, name: "ПСЧ-302 (16)" }`.

`SessionState`: `{ mode, incidentId }`.
- `mode`: `incident` — активный боевой выезд (карточка и журнал выезда плюс все реестры); `normal` — штатный режим, выезда нет, только реестры. **Режим решает бэкенд**, фронт только отображает нужный набор вкладок.
- `incidentId`: активный выезд при `incident`; `null` в штатном режиме.

Фронт опрашивает `/me/state` каждые 15 с, пока пользователь в системе. Как только меняется `mode` (например, поступил вызов) или при `incident` приходит другой `incidentId`, фронт переключает экран: новый выезд сразу открывает карточку. Если появятся push-уведомления через оболочку, опрос можно будет реже.

## Боевой выезд

| Метод | Адрес | Ответ |
|---|---|---|
| GET | `/incidents/{id}` | `Incident` |
| GET | `/incidents/{id}/events` | `IncidentEvent[]`: последние события, новые сверху |
| GET | `/incidents/{id}/dispatch-log` | `IncidentEvent[]`: журнал пункта связи подразделения |
| GET | `/incidents/{id}/reaction` | `IncidentReaction` |
| GET | `/incidents/{id}/water-sources?radius=1500` | `WaterObject[]`: водоисточники в радиусе от места ЧС, м. Фронт запрашивает наибольший радиус (1500 м) один раз; кнопки 500 / 1000 / 1500 м отсекают точки за кругом на фронте, без нового запроса |

Карточку выезда, события, журнал пункта связи и реагирование фронт перезапрашивает каждые 15 с; водоисточники — без опроса.

`Incident`: `id`, `code`, `calledAt` (от него идёт таймер «С момента вызова»), `createdAt`, `type`, `rank`, `event`, `address`, `location`, `applicantPhone`, `areaM2`, `crewCount`, `vehicleCount`, `extinguishTime` («чч:мм:сс»), `status`, `isErroneous`, `unit`.

`IncidentEvent`: `{ at, title, detail }`.

`IncidentReaction`: разделы `tech`, `crew`, `objects`, `steps`, `agents`, `followup`, `auxiliary`, `services`. Каждый — таблица `{ columns: string[], rows: string[][] }` с готовыми к показу значениями или `null`, если сведений нет («Нет данных»). Подписи таблиц задаёт фронт.

## Водоисточники

| Метод | Адрес | Ответ |
|---|---|---|
| GET | `/water-sources` | `WaterArea`: район выезда подразделения пользователя |

`WaterArea`: `center` (центр карты) и `objects: WaterObject[]`.

`WaterObject`: `id`, `type` (`hydrant` / `source`), `condition` (`good` — исправен, `bad` — неисправен, `water` — водоисточник доступен), `lat`, `lng`, `address`, `kind` («Т-100», «Пруд»), `number`, `unit`.

## Реестр боевых выездов

`GET /trips?period&unit&status&search&sort&page&pageSize` → `Page<Trip>`

- `period`: `all` | `today` | `yesterday` | `week` (7 дней). «Сегодня» — по часам сервера, в московском времени.
- `unit`: название подразделения или пусто; `status`: `В пути` | `Прибытие` | `Завершено` или пусто.
- `search`: подстрока адреса без учёта регистра; `sort`: `desc` | `asc` по `startedAt`.

`Trip`: `id`, `startedAt`, `status`, `type`, `rank`, `duration` («чч:мм»), `unit`, `address`.

`GET /trips/filters` → `{ units: string[] }`: варианты фильтра «Подразделение».

## Журнал перекрытых проездов

`GET /road-closures?status&search&sort&page&pageSize` → `Page<RoadClosure>`. Поиск — по адресу, сортировка — по `startedAt`.

`RoadClosure`: `id`, `startedAt`, `source`, `phone`, `address`, `acknowledged: { name, role }[]`, `status`, `openingAt`.

`GET /road-closures/filters` → `{ statuses: string[] }`.

## Реестр объектов защиты

`GET /objects?state&type&fpo&guarded&gas&search&sort&page&pageSize` → `Page<ProtectedObject>`
- `guarded`, `gas`: `true` | `false` или пусто; `search`: подстрока наименования; `sort`: `asc` | `desc` по наименованию или пусто (порядок по номеру).

`ProtectedObject`: `id`, `name`, `type`, `address`, `state`, `guarded`, `people`, `fireRank`, `floors`, `gas`, `power` (В), `fpo` (класс функциональной пожарной опасности, «Ф1.3»).

`GET /objects/filters` → `{ states, types, fpo }`.

Карточка объекта:

| Метод | Адрес | Ответ |
|---|---|---|
| GET | `/objects/{id}` | `ObjectDetail`; `404` — полной карточки у объекта нет |
| GET | `/objects/{id}/contacts?page&pageSize` | `Page<ObjectContact>`: `{ name, phone, note, isPriority }` |
| GET | `/objects/{id}/people-checks?page&pageSize` | `Page<ObjectPeopleCheck>`: `{ checkedAt, nightStay, total, lowMobility }` |
| GET | `/objects/{id}/fires?page&pageSize` | `Page<ObjectFire>`: `{ at, rank, areaM2, dead, injured, rescued }` |
| GET | `/objects/{id}/attachments` | `ObjectAttachment[]`: `{ id, name, url, sizeBytes }`. Ссылка открывается обычным переходом (`<a href download>`) — без заголовка `Authorization`, относительный адрес разрешится от адреса страницы, а не API. Поэтому `url` — абсолютный адрес, доступный без `Authorization` (например, подписанная ссылка с ограниченным сроком), а файл отдаётся с `Content-Disposition: attachment` |
| GET | `/objects/{id}/water-sources?radius=500` | `WaterObject[]` (тот же формат, что у выезда): водоисточники в радиусе от объекта, м. Показываются на карте в карточке объекта, на полном экране и на большой карте |

`ObjectDetail` — типизированные поля: `id`, `name`, `type`, `state`, `address`, `location`, `fireRank`, `fpo`, `areaM2`, `heightM`, `floors`, `fireResistance`, `residentialRooms`, `nonResidentialRooms`, `entrances`, `elevators`, `freightElevator`, `hasAupt`, `hasAps`, `automationType`, `district`, `nearestStationKm`, `hasPoo`, `garrison`, `owner`, `nightStay`, `note`. Подписи строк задаёт фронт.

Пока фронт ждёт `ObjectDetail`, он показывает сводку из строки реестра. Если полной карточки нет (`404`), остаётся только сводка, как в макете. При другой ошибке — сводка с кнопкой «Повторить». Водоисточники объекта фронт запрашивает только после успешной загрузки `ObjectDetail`, списки вкладок — только при открытии своей вкладки.

## Маршруты

Маршруты бэкенд **не строит**: кнопки «Построить маршрут…» отдают оболочке точку назначения (`/_native/route?lat=…&lon=…`), она предлагает выбрать навигатор; маршрут — от текущего местоположения устройства (`src/services/navigator.ts`, `docs/WEBVIEW.md`). Бэкенду достаточно отдавать координаты места ЧС (`Incident.location`) и водоисточников.

## Открытые вопросы

1. **Журнал учёта работы** (вкладка полноэкранной карточки объекта): в макете пустая, формат записей не определён — эндпоинт не заведён.
2. **Push о новом выезде** через оболочку WebView вместо опроса `/me/state` — по готовности оболочки.
3. **Домен страницы и API.** Сейчас страница на `101-pumo.vercel.app`, а cookie выдаёт сайт: тогда это сторонняя cookie — нужны CORS с учётными данными, `SameSite=None; Secure` и `setAcceptThirdPartyCookies` в оболочке. Если отдавать страницу с домена сайта (или проксировать API через домен страницы), этих условий не нужно.
