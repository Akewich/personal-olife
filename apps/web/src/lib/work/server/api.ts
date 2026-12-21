import 'server-only';
import { get } from '@/services/api/base';
import { API_ROUTES } from '@/services/api/route';
import { workspaceContract } from '@/types/work/contracts';

export function readWorkspace() {
  return get(API_ROUTES.WORK.WORKSPACE, { schema: workspaceContract });
}
