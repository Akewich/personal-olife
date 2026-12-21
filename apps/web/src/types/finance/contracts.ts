import { z } from 'zod';
import { financeEntry } from './index';

export const financeEntriesContract = z.array(financeEntry);
