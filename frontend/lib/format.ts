export function formatEth(wei: string | number): string {
  if (typeof wei === 'string') {
    return (BigInt(wei) / BigInt(10 ** 15)).toString() + ' ETH'
  }
  return (wei / 10 ** 18).toFixed(4) + ' ETH'
}

export function formatAddress(address: string | null): string {
  if (!address) return ''
  return address.slice(0, 6) + '...' + address.slice(-4)
}

export function formatDate(timestamp: string | number): string {
  const date = new Date(typeof timestamp === 'string' ? parseInt(timestamp) * 1000 : timestamp)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatGasNumber(gas: number): string {
  if (gas >= 1000000) {
    return (gas / 1000000).toFixed(2) + 'M'
  }
  if (gas >= 1000) {
    return (gas / 1000).toFixed(2) + 'K'
  }
  return gas.toString()
}

export function truncateText(text: string, length: number = 100): string {
  if (text.length <= length) return text
  return text.slice(0, length) + '...'
}
