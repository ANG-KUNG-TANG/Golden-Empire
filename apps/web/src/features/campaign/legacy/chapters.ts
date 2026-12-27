import actsix from '../../../../../../content/campaigns/succession.json'
export { actsix }
export const reforms = [
  {
    label: 'Rice levy',
    options: [
      ['Open the granaries', -15, 8, 9],
      ['Collect in silver', 22, -6, -3],
    ],
  },
  {
    label: 'Justice',
    options: [
      ['Seat local judges', -7, 14, 4],
      ['Appoint inspectors', 7, 2, 7],
    ],
  },
  {
    label: 'Roads',
    options: [
      ['Repair the ferries', -10, 4, 12],
      ['Post royal tolls', 13, -6, -2],
    ],
  },
] as const
export const measures = ['Treasury', 'Loyalty', 'Stability']
export const minimum = [50, 60, 60]
export const weights = [30, 25, 20, 15, 10]
export const factors = [
  'Stability',
  'Civilian protection',
  'Supply',
  'Diplomacy',
  'Army preservation',
]
