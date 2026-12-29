import { acts } from '../command/chronicle'
import { levels } from '../command/theater'
import { chapters, themes } from './model'

// These are fictional campaigns. The historical guide and the older replay catalog
// keep their original six acts and mission numbering.
export const frontActs = [
  ...acts,
  { roman: 'VII', title: 'The delta leagues', ids: [46, 47, 48, 49, 50, 51, 52] },
  { roman: 'VIII', title: 'The teak passes', ids: [53, 54, 55, 56, 57, 58, 59] },
]
export const frontActOf = (m: number) => frontActs.findIndex((a) => a.ids.includes(m))
export const frontBattles = frontActs.flatMap((a) => a.ids)
export const frontLevels = (m: number) => (frontActOf(m) >= acts.length ? 7 : levels(m))
export const frontThemes = [
  ...themes,
  'Fictional campaign · The delta leagues have closed the rice ports. Secure the ferries before marching on the twin cities.',
  'Fictional campaign · The caravan towns have broken their pact. Take the mountain roads and reunite the two courts.',
]
export const frontChapters: Record<number, string[]> = {
  ...chapters,
  46: [
    'Three Ferries',
    'The ferrymen will open the river for any two market towns you can hold. Choose your crossings.',
  ],
  47: [
    'The Rice Exchange',
    'Take the two marked markets and keep 125 gold in the treasury at dawn.',
  ],
  48: [
    'Salt on the Tide',
    'Escort two salt barges to the eastern sea lane. Only one can depart each round.',
  ],
  49: [
    'Letters in the Reeds',
    'Collect both seals from the outlying markets and return a fighting company to camp.',
  ],
  50: [
    'The Lacquer Gate',
    'Break an enemy wall and occupy the eastern city. The market road offers a flank.',
  ],
  51: ['The Outer Anchorage', 'Land two companies from the transports beside the marked quay.'],
  52: [
    'The Twin Courts',
    'Take both cities and the far market. Keep all three for two enemy replies.',
  ],
  53: [
    'The Teak Road',
    'Send three fighting companies out through the east city. The rear guard must survive.',
  ],
  54: ['The Hill Pact', 'Hold both outer markets through two enemy replies.'],
  55: ['The Missing Scouts', 'Reach both scout camps and secure the palm town.'],
  56: ['The Bronze Train', 'Escort the protected gun crew into the eastern city.'],
  57: ['The Toll Collectors', 'Secure the eastern city and one market. Keep 125 gold at dawn.'],
  58: ['The Last Stockade', 'Breach an enemy wall and take the far market and the eastern city.'],
  59: [
    'A Council of Cities',
    'Unite both cities and two outlying towns for two consecutive rounds.',
  ],
}
