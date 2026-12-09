import type { PaginatedResult } from '../types/domain';

/**
 * Recorre todas las páginas de un endpoint paginado de forma segura
 * usando el tamaño real devuelto por el servidor para no truncar resultados.
 */
export async function fetchAllPages<T>(
  fetcher: (page: number, size: number) => Promise<PaginatedResult<T>>,
  options?: { pageSize?: number; maxPages?: number },
): Promise<T[]> {
  const pageSize = options?.pageSize ?? 100;
  const maxPages = options?.maxPages ?? 30;

  const first = await fetcher(0, pageSize);
  const collected: T[] = [...first.items];

  if (first.items.length === 0 || collected.length >= first.total) {
    return collected;
  }

  const effectiveSize = first.items.length;
  const totalPages = Math.min(maxPages, Math.ceil(first.total / effectiveSize));
  for (let page = 1; page < totalPages; page += 1) {
    const res = await fetcher(page, pageSize);
    if (res.items.length === 0) break;
    collected.push(...res.items);
    if (collected.length >= res.total) break;
  }

  return collected;
}
