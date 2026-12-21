import { z } from 'zod';

export const identifier = z.uuid();
export const version = z.number().int().positive();
export const title = z.string().trim().min(1).max(160);

export const taskFields = z.object({
  title,
  dueDate: z.iso.date().nullable(),
  goalId: identifier.nullable(),
  completed: z.boolean(),
});

export const changeSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('createTask'), task: taskFields }),
  z.object({ type: z.literal('updateTask'), id: identifier, version, task: taskFields }),
  z.object({ type: z.literal('deleteTask'), id: identifier, version }),
  z.object({ type: z.literal('createGoal'), title }),
  z.object({ type: z.literal('updateGoal'), id: identifier, version, title }),
  z.object({ type: z.literal('deleteGoal'), id: identifier, version }),
]);

export const requestSchema = z.object({ requestId: identifier, change: changeSchema });
export type Change = z.infer<typeof changeSchema>;
export type ChangeRequest = z.infer<typeof requestSchema>;
export type TaskFields = z.infer<typeof taskFields>;
