import type { DailyRecord } from '../types/funnel';
import { SEED_PART_1 } from './dailySeedPart1';
import { SEED_PART_2 } from './dailySeedPart2';
import { SEED_PART_3 } from './dailySeedPart3';

export const INITIAL_DAILY_RECORDS: DailyRecord[] = [...SEED_PART_1, ...SEED_PART_2, ...SEED_PART_3];
