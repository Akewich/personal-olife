import { z } from 'zod';
import { identifier, taskFields, title, version } from './index';

const task = taskFields.extend({ id: identifier, version, completedAt: z.iso.datetime({ offset: true }).nullable() });
const goal = z.object({ id: identifier, version, title });
export const workspaceContract = z.object({ tasks: z.array(task), goals: z.array(goal) });

export type Task = z.infer<typeof task>;
export type Goal = z.infer<typeof goal>;
export type Workspace = z.infer<typeof workspaceContract>;
