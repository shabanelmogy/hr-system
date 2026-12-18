import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { BranchUseCases } from '../../application/branch-use-cases';
import { useBranchUseCases } from '../../composition/use-branch-use-cases';
import type { BranchQuery, BranchRequest } from '../../domain/models/branch';
import { branchKeys } from './branch-keys';

export function useBranchesPage(query: BranchQuery) {
  const useCases = useBranchUseCases();
  return useQuery({
    queryKey: branchKeys.list(query),
    queryFn: () => useCases.getPage(query),
    placeholderData: (previous) => previous,
  });
}

export function useBranchLookup(enabled = true) {
  const useCases = useBranchUseCases();
  return useQuery({
    queryKey: branchKeys.lookup(),
    queryFn: () => useCases.getLookup(),
    enabled,
    staleTime: 5 * 60_000,
  });
}

function useInvalidatingBranchMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables, useCases: BranchUseCases) => Promise<TResult>,
) {
  const useCases = useBranchUseCases();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: TVariables) => mutationFn(variables, useCases),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: branchKeys.all }),
  });
}

export function useSaveBranch() {
  return useInvalidatingBranchMutation(
    ({ id, request }: { id: number | null; request: BranchRequest }, useCases) =>
      useCases.save({ id, request }),
  );
}

export function useBulkCreateBranches() {
  return useInvalidatingBranchMutation(
    (requests: readonly BranchRequest[], useCases) => useCases.bulkCreate(requests),
  );
}

export function useArchiveBranch() {
  return useInvalidatingBranchMutation((id: number, useCases) => useCases.archive(id));
}

export function useRestoreBranch() {
  return useInvalidatingBranchMutation((id: number, useCases) => useCases.restore(id));
}

export function useCloseBranch() {
  return useInvalidatingBranchMutation(
    ({ id, closedOn }: { id: number; closedOn: string }, useCases) => useCases.close(id, closedOn),
  );
}

export function useReopenBranch() {
  return useInvalidatingBranchMutation((id: number, useCases) => useCases.reopen(id));
}
