import mission from '../../../content/campaigns/B01.json'
import character from '../../../content/characters/CHR-B01.json'
import sword from '../../../content/equipment/W01.json'
import kits from '../../../content/troops/kits.json'
import manifest from '../../../content/manifest.json'

export const battleId = (index: number) => `B${String(index + 1).padStart(2, '0')}`
export { mission, character, sword, kits }
export type Kit = (typeof kits)[number]

export function asset(id: string) {
  const record = manifest.assets.find((item) => item.assetId === id)
  if (!record) throw new Error(`Unknown asset ${id}`)
  return record
}
