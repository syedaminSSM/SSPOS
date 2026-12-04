export const saleQueryKeys = {
  drafts: ["sales", "drafts"] as const,
  history: (search: string) => ["sales", "history", search] as const,
  historyFilters: ["sales", "history-filters"] as const,
  customerSearch: (query: string) => ["customers", "search", query] as const,
};
