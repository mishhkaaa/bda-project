const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

export async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`API Error: ${response.status} - ${error}`)
  }

  return response.json()
}

export const api = {
  // Datasets
  getDatasets: (params?: Record<string, string>) =>
    apiCall(`/api/datasets${params ? `?${new URLSearchParams(params)}` : ''}`),
  
  getDataset: (id: string) =>
    apiCall(`/api/datasets/${id}`),
  
  createDataset: (data: any) =>
    apiCall('/api/datasets', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  updateDataset: (id: string, data: any) =>
    apiCall(`/api/datasets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Transactions
  getTransactions: (params?: Record<string, string>) =>
    apiCall(`/api/transactions${params ? `?${new URLSearchParams(params)}` : ''}`),
  
  getTransaction: (txHash: string) =>
    apiCall(`/api/transactions/${txHash}`),
  
  logTransaction: (data: any) =>
    apiCall('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Stats
  getGasStats: () =>
    apiCall('/api/transactions/stats'),
}
