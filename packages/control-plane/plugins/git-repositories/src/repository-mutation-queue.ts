export type RepositoryMutationScope = { readonly projectId: string; readonly repositoryId: string };

export function createRepositoryMutationQueue() {
  let open = true;
  let barrier = Promise.resolve();
  const writers = new Map<string, Promise<void>>();
  const orderedReaders = new Map<string, Promise<void>>();
  function schedule<Result>(tails: Map<string, Promise<void>>, scope: RepositoryMutationScope, operation: () => Promise<Result>): Promise<Result> {
    if (!open) return Promise.reject(new Error("repository service is closed"));
    if (![scope.projectId, scope.repositoryId].every((id) => /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(id))) {
      return Promise.reject(new Error("invalid repository mutation scope"));
    }
    const key = `${scope.projectId}/${scope.repositoryId}`;
    const result = Promise.all([barrier, writers.get(key), orderedReaders.get(key)]).then(operation);
    const settled = result.then(() => undefined, () => undefined);
    tails.set(key, settled);
    void settled.then(() => { if (tails.get(key) === settled) tails.delete(key); });
    return result;
  }
  return {
    exclusive<Result>(operation: () => Promise<Result>): Promise<Result> {
      if (!open) return Promise.reject(new Error("repository service is closed"));
      const result = Promise.all([barrier, ...writers.values(), ...orderedReaders.values()]).then(operation);
      barrier = result.then(() => undefined, () => undefined);
      return result;
    },
    mutate<Result>(scope: RepositoryMutationScope, operation: () => Promise<Result>): Promise<Result> {
      return schedule(writers, scope, operation);
    },
    readInMutationOrder<Result>(scope: RepositoryMutationScope, operation: () => Promise<Result>): Promise<Result> {
      return schedule(orderedReaders, scope, operation);
    },
    close(): Promise<void> {
      open = false;
      return Promise.all([barrier, ...writers.values(), ...orderedReaders.values()]).then(() => undefined);
    }
  };
}
