import { useMemo } from 'react';
import { getOwnerProjectMenu } from '../constants/constants';

export const useProjectMenu = (projectId: string) =>
  useMemo(() => getOwnerProjectMenu(projectId), [projectId]);