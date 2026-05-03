import { useState } from "react";

export interface PaginationState {
  page: number;
  itemsPerPage: number;
}

export function usePagination(initial?: Partial<PaginationState>) {
  const [state, setState] = useState<PaginationState>({
    page: initial?.page ?? 1,
    itemsPerPage: initial?.itemsPerPage ?? 20,
  });

  return {
    ...state,
    setPage: (page: number) => setState((s) => ({ ...s, page })),
    setItemsPerPage: (itemsPerPage: number) =>
      setState((s) => ({ ...s, itemsPerPage, page: 1 })),
    reset: () => setState({ page: 1, itemsPerPage: state.itemsPerPage }),
  };
}
