import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CostCenterUseCases } from '../../application/cost-center-use-cases';
import { useCostCenterUseCases } from '../../composition/use-cost-center-use-cases';
import type { CostCenterQuery, CostCenterRequest } from '../../domain/models/cost-center';
import { costCenterKeys } from './cost-center-keys';

export function useCostCentersPage(query: CostCenterQuery) {
  const useCases = useCostCenterUseCases();
  return useQuery({
    queryKey: costCenterKeys.list(query),
    queryFn: () => useCases.getPage(query),
    placeholderData: (previous) => previous,
  });
}

export function useCostCenterLookup(enabled = true) {
  const useCases = useCostCenterUseCases();
  return useQuery({
    queryKey: costCenterKeys.lookup(),
    queryFn: () => useCases.getLookup(),
    enabled,
    staleTime: 5 * 60_000,
  });
}

function useInvalidatingCostCenterMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables, useCases: CostCenterUseCases) => Promise<TResult>,
) {
  const useCases = useCostCenterUseCases();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: TVariables) => mutationFn(variables, useCases),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: costCenterKeys.all }),
  });
}

export function useSaveCostCenter() {
  return useInvalidatingCostCenterMutation(
    ({ id, request }: { id: number | null; request: CostCenterRequest }, useCases) =>
      useCases.save({ id, request }),
  );
}

export function useBulkCreateCostCenters() {
  return useInvalidatingCostCenterMutation(
    (requests: readonly CostCenterRequest[], useCases) => useCases.bulkCreate(requests),
  );
}

export function useArchiveCostCenter() {
  return useInvalidatingCostCenterMutation((id: number, useCases) => useCases.archive(id));
}

export function useRestoreCostCenter() {
  return useInvalidatingCostCenterMutation((id: number, useCases) => useCases.restore(id));
}
