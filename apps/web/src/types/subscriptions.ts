import { z } from 'zod';

const fields = z.object({
  name: z.string().trim().min(1).max(120),
  amountSatang: z.number().int().min(1).max(999_999_999),
  cycle: z.enum(['monthly', 'yearly']),
  nextBillDate: z.iso.date(),
});

const identity = {
  id: z.uuid(),
  version: z.number().int().positive(),
};

export const subscriptionsContract = z.array(fields.extend(identity));
export type Subscription = z.infer<typeof subscriptionsContract>[number];

export const subscriptionRequest = z.object({
  requestId: z.uuid(),
  change: z.discriminatedUnion('type', [
    z.object({ type: z.literal('create'), subscription: fields }),
    z.object({ type: z.literal('update'), subscription: fields, ...identity }),
    z.object({ type: z.literal('delete'), ...identity }),
  ]),
});
export type SubscriptionChange = z.infer<typeof subscriptionRequest>['change'];
