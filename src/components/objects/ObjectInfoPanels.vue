<script setup lang="ts">
// Общие вкладки карточки объекта: в модалке и на полном экране одинаковые (как в прототипе).
// variant='full' — чуть более просторная раскладка полноэкранной карточки.
// Списки (контакты, журнал людей, история пожаров, вложения) — отдельные запросы со страницами.
import { computed, ref } from 'vue';
import type { ObjectDetail } from '../../api/types';
import { useObjectAttachments, useObjectContacts, useObjectFires, useObjectPeople } from '../../queries/objects';
import { formatDate, formatNumber, orDash, yesNo } from '../../utils/format';
import type { ObjectPanel } from './types';
import { fireParams, mainParams, objectMetrics } from './objectRows';
import EmptyState from '../common/EmptyState.vue';
import QueryState from '../common/QueryState.vue';
import TablePagination from '../common/TablePagination.vue';
import InfoRow from './InfoRow.vue';

const props = withDefaults(defineProps<{ panel: ObjectPanel; detail: ObjectDetail; variant?: 'modal' | 'full' }>(), { variant: 'modal' });

const id = computed(() => props.detail.id);
// Запросы списков включаются только на своей вкладке.
const idFor = (panel: ObjectPanel) => computed(() => (props.panel === panel ? id.value : null));

const contactsPage = ref(1);
const contactsSize = ref(50);
const contacts = useObjectContacts(idFor('contacts'), () => ({ page: contactsPage.value, pageSize: contactsSize.value }));

const peoplePage = ref(1);
const peopleSize = ref(10);
const people = useObjectPeople(idFor('people'), () => ({ page: peoplePage.value, pageSize: peopleSize.value }));

const firesPage = ref(1);
const firesSize = ref(10);
const fires = useObjectFires(idFor('history'), () => ({ page: firesPage.value, pageSize: firesSize.value }));

const attachments = useObjectAttachments(idFor('attachments'));
const sizeLabel = (bytes: number) => `${formatNumber(bytes / 1024 / 1024)} МБ`;
</script>

<template>
  <div class="object-info-panels" :class="{ 'object-info-panels--full': variant === 'full' }">
    <template v-if="panel === 'characteristics'">
      <div class="object-info-panels__metrics">
        <div v-for="m in objectMetrics(detail)" :key="m.label" class="object-info-panels__metric">
          <strong class="object-info-panels__metric-value">{{ m.value }}</strong>
          <span class="object-info-panels__metric-label">{{ m.label }}</span>
        </div>
      </div>
      <div class="object-info-panels__grid">
        <div class="object-info-panels__card">
          <h3 class="object-info-panels__card-title">Основные параметры</h3>
          <InfoRow v-for="r in mainParams(detail)" :key="r.key" :label="r.key" :value="r.value" />
        </div>
        <div class="object-info-panels__column">
          <div class="object-info-panels__card">
            <h3 class="object-info-panels__card-title">Противопожарные характеристики</h3>
            <InfoRow v-for="r in fireParams(detail)" :key="r.key" :label="r.key" :value="r.value" />
          </div>
          <div class="object-info-panels__engineering">Инженерные системы <svg class="object-info-panels__engineering-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m5 9 7 7 7-7" /></svg></div>
        </div>
      </div>
    </template>

    <template v-else-if="panel === 'contacts'">
      <div class="object-info-panels__frame">
        <table class="object-info-panels__table">
          <colgroup><col style="width:30%" /><col style="width:24%" /><col style="width:20%" /><col /></colgroup>
          <thead><tr>
            <th class="object-info-panels__head-cell" scope="col">ФИО</th><th class="object-info-panels__head-cell" scope="col">Телефон</th>
            <th class="object-info-panels__head-cell" scope="col">Примечание</th><th class="object-info-panels__head-cell" scope="col">Приоритетный контакт</th>
          </tr></thead>
          <tbody>
            <tr v-for="(c, i) in contacts.data.value?.items" :key="i" class="object-info-panels__row">
              <td class="object-info-panels__cell">{{ c.name }}</td><td class="object-info-panels__cell">{{ orDash(c.phone) }}</td>
              <td class="object-info-panels__cell">{{ orDash(c.note) }}</td><td class="object-info-panels__cell">{{ yesNo(c.isPriority) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <QueryState v-if="!contacts.data.value" compact :loading="!contacts.error.value" :error="contacts.error.value" @retry="contacts.refetch()" />
      <EmptyState v-else-if="!contacts.data.value.total" :size="variant === 'full' ? 'large' : 'compact'" />
      <TablePagination v-model:page="contactsPage" v-model:page-size="contactsSize" class="object-info-panels__pagination" label="контакты" :total="contacts.data.value?.total ?? 0" :page-sizes="[10, 25, 50]" />
    </template>

    <template v-else-if="panel === 'attachments'">
      <QueryState v-if="!attachments.data.value" :loading="!attachments.error.value" :error="attachments.error.value" @retry="attachments.refetch()" />
      <EmptyState v-else-if="!attachments.data.value.length" clip :size="variant === 'full' ? 'large' : 'default'" />
      <ul v-else class="object-info-panels__files">
        <li v-for="f in attachments.data.value" :key="f.id"><a class="object-info-panels__file" :href="f.url" :download="f.name">{{ f.name }}</a> · {{ sizeLabel(f.sizeBytes) }}</li>
      </ul>
    </template>

    <template v-else-if="panel === 'history'">
      <div class="object-info-panels__frame">
        <table class="object-info-panels__table">
          <thead><tr>
            <th class="object-info-panels__head-cell" scope="col">Дата</th>
            <th class="object-info-panels__head-cell" scope="col">Ранг пожара</th>
            <th class="object-info-panels__head-cell" scope="col">Площадь пожара<br />(м²)</th>
            <th class="object-info-panels__head-cell" scope="col">Кол-во погибших</th>
            <th class="object-info-panels__head-cell" scope="col">Кол-во пострадавших</th>
            <th class="object-info-panels__head-cell" scope="col">Кол-во спасенных</th>
          </tr></thead>
          <tbody>
            <tr v-for="(f, i) in fires.data.value?.items" :key="i" class="object-info-panels__row">
              <td class="object-info-panels__cell">{{ formatDate(f.at) }}</td><td class="object-info-panels__cell">{{ orDash(f.rank) }}</td>
              <td class="object-info-panels__cell">{{ orDash(f.areaM2) }}</td><td class="object-info-panels__cell">{{ f.dead }}</td>
              <td class="object-info-panels__cell">{{ f.injured }}</td><td class="object-info-panels__cell">{{ f.rescued }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <QueryState v-if="!fires.data.value" compact :loading="!fires.error.value" :error="fires.error.value" @retry="fires.refetch()" />
      <EmptyState v-else-if="!fires.data.value.total" :size="variant === 'full' ? 'large' : 'compact'" />
      <TablePagination v-else v-model:page="firesPage" v-model:page-size="firesSize" class="object-info-panels__pagination" label="история пожаров" :total="fires.data.value.total" />
    </template>

    <template v-else-if="panel === 'people'">
      <div class="object-info-panels__frame">
        <table class="object-info-panels__table">
          <colgroup><col style="width:26%" /><col style="width:30%" /><col style="width:25%" /><col /></colgroup>
          <thead><tr>
            <th class="object-info-panels__head-cell" scope="col">Дата проверки</th><th class="object-info-panels__head-cell" scope="col">Ночное пребывание людей</th>
            <th class="object-info-panels__head-cell" scope="col">Общее кол-во человек</th><th class="object-info-panels__head-cell" scope="col">Маломобильные</th>
          </tr></thead>
          <tbody>
            <tr v-for="(p, i) in people.data.value?.items" :key="i" class="object-info-panels__row">
              <td class="object-info-panels__cell">{{ formatDate(p.checkedAt) }}</td><td class="object-info-panels__cell">{{ yesNo(p.nightStay) }}</td>
              <td class="object-info-panels__cell">{{ orDash(p.total) }}</td><td class="object-info-panels__cell">{{ orDash(p.lowMobility) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <QueryState v-if="!people.data.value" compact :loading="!people.error.value" :error="people.error.value" @retry="people.refetch()" />
      <EmptyState v-else-if="!people.data.value.total" :size="variant === 'full' ? 'large' : 'compact'" />
      <TablePagination v-model:page="peoplePage" v-model:page-size="peopleSize" class="object-info-panels__pagination" label="журнал учёта людей" :total="people.data.value?.total ?? 0" />
    </template>
  </div>
</template>

<style lang="scss" scoped>
.object-info-panels {
  // Характеристики — компактная сетка с пунктирными разделителями.
  &__metrics {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 7px;
    min-height: 75px;
    padding: 13px 15px;
    border-radius: 14px;
    background: linear-gradient(125deg, var(--cold), var(--mist));
  }

  &__metric {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  &__metric-value {
    font-size: 23px;
    font-weight: 700;
    line-height: 1;
  }

  &__metric-label {
    color: var(--slate-43);
    font-size: 12px;
    line-height: 1.22;
    white-space: pre-line;
  }

  &__grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: start;
    gap: 13px;
    margin-top: 12px;
  }

  &__column {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  &__card {
    min-width: 0;
    padding: 11px 13px 10px;
    border-radius: 13px;
    background: linear-gradient(135deg, var(--mist), var(--cold));
  }

  &__card-title {
    margin: 0 0 7px;
    font-size: 13px;
    font-weight: 750;
    line-height: 1.25;
  }

  &__engineering {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 43px;
    padding: 7px 13px;
    border-radius: 13px;
    background: linear-gradient(115deg, var(--cold), var(--cold));
    color: var(--ink);
    font-size: 13px;
    font-weight: 750;
  }

  &__engineering-icon {
    width: 27px;
    height: 27px;
    padding: 6px;
    border-radius: 50%;
    background: var(--white);
    fill: none;
    stroke: var(--slate-25);
    stroke-width: 2.1;
  }

  // Контакты, история и журнал учета людей.
  // Вложения: список файлов.
  &__files {
    margin: 0;
    padding: 16px 4px;
    list-style: none;
    color: var(--slate-47);
    font-size: 14px;
    line-height: 2.2;
  }

  &__file { color: var(--orange-action); }

  // Таблицы — в общем виде реестров (styles/abstracts/_registry.scss).
  &__frame {
    @include registry-frame;
    overflow: hidden;
  }

  &__table { @include registry-table; }

  &__head-cell { @include registry-head-cell($sticky: false, $center-first: false); }

  &__row { @include registry-row-static('.object-info-panels__cell'); }

  &__cell {
    @include registry-cell;
    vertical-align: top;
  }

  // Полноэкранная карточка: просторнее отступы, крупнее заголовки таблиц.
  &--full &__metrics {
    padding-top: 16px;
    padding-bottom: 16px;
  }

  &--full &__grid {
    gap: 16px;
    margin-top: 16px;
  }

  &--full &__card { padding: 14px 15px; }

  &--full &__pagination { margin-top: 6px; }
}

</style>
