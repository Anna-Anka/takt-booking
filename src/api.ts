import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
import type { Business } from '@shared/model'

const REFRESH_MS = 30_000

export async function request<T>(path: string, data?: unknown): Promise<T> {
  const response = await fetch(
    '/api' + path,
    data
      ? {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {},
  )

  const result = await response.json()

  if (!response.ok) {
    throw Error(result.message)
  }

  return result
}

export function useData<T>(path: string) {
  return useQuery({
    queryKey: [path],
    queryFn: () => request<T>(path),
    retry: false,
    refetchInterval: REFRESH_MS,
  })
}

type Account = {
  phone?: string
  business?: Business
}

type Action = {
  path: string
  data?: unknown
}

export function useAccount() {
  return useData<Account>('/me')
}

export function useAction(done?: () => void) {
  const client = useQueryClient()

  return useMutation({
    mutationFn: ({ path, data = {} }: Action) => request(path, data),
    onSettled: async () => {
      await client.invalidateQueries()
    },
    onSuccess: done,
  })
}
