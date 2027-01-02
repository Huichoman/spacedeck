/**
 * A value created on first use and shared afterwards. A failed creation is not kept: the next
 * caller tries again, so a failure at start (a refused token, a backend still waking) does not
 * last for the life of the process.
 */
export function retryingLazy<T>(create: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => {
    pending ??= create().catch((cause) => {
      pending = undefined;
      throw cause;
    });
    return pending;
  };
}
