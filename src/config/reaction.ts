// Вкладки блока «Реагирование» карточки и журнала боевого выезда. Данные — из API (IncidentReaction).
import type { ReactionSection } from '../api/types';

export type ReactionPane = 'reaction' | 'auxiliary' | 'services';
export type ReactionSub = Exclude<ReactionSection, 'auxiliary' | 'services'>;

export const reactionPanes: { id: ReactionPane; label: string }[] = [
  { id: 'reaction', label: 'Реагирование' },
  { id: 'auxiliary', label: 'Вспомогательная техника' },
  { id: 'services', label: 'РСЧС' },
];

export const reactionSubtabs: { id: ReactionSub; label: string }[] = [
  { id: 'tech', label: 'Техника' },
  { id: 'crew', label: 'Личный состав' },
  { id: 'objects', label: 'Объекты' },
  { id: 'steps', label: 'Этапы тушения' },
  { id: 'agents', label: 'Огнетушащие средства' },
  { id: 'followup', label: 'Последующие действия' },
];

/** Подписи таблиц (для скринридера и заголовков). */
export const reactionTableLabels: Record<ReactionSection, string> = {
  tech: 'Задействованная техника',
  crew: 'Личный состав боевого выезда',
  objects: 'Объекты боевого выезда',
  steps: 'Этапы тушения',
  agents: 'Огнетушащие средства',
  followup: 'Последующие действия',
  auxiliary: 'Вспомогательная техника боевого выезда',
  services: 'Силы РСЧС боевого выезда',
};
