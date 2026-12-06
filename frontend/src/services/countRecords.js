// Some collection endpoints expose details per record without a count.
export async function countRecords(records, listDetails, countKey, signal) {
  const counted = [...records]
  let next = 0

  async function worker() {
    while (!signal.aborted && next < records.length) {
      const index = next++
      const record = records[index]
      try {
        const details = await listDetails(record.id, signal)
        counted[index] = { ...record, [countKey]: details.length }
      } catch {
        // A failed detail read leaves the count unavailable.
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(4, records.length) }, worker))
  return counted
}
