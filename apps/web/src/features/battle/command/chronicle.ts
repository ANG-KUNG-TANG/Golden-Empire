import tactical from '../../../../../../content/campaigns/tactical.json'
// Historical context for the original missions and dramatized engagements. Keep story IDs stable.
export const acts = [
  {
    roman: 'I',
    title: 'The making of a commander',
    date: '1530s–1540s',
    ids: [1, 29, 2, 3, 24, 30, 4],
    history:
      'In 1539 Tabinshwehti took control of Lower Burma and moved his capital to Pegu. The new capital linked the Toungoo court to the coast and its commercial wealth.',
    source: 0,
  },
  {
    roman: 'II',
    title: 'The restoration',
    date: '1550–1552',
    ids: [5, 31, 6, 7, 32, 8, 9],
    history:
      'The assassination of Tabinshwehti left Bayinnaung fighting to establish his authority. He secured Hanthawaddy, now Bago, and made it his capital.',
    source: 1,
  },
  {
    roman: 'III',
    title: 'The northern kingdoms',
    date: '1553–1557',
    ids: [10, 25, 33, 11, 26, 34, 12],
    history:
      'Bayinnaung’s army captured Ava, also called Inwa, in 1555. The following campaigns reached the Shan states. This changed who controlled the routes north from the Irrawaddy valley.',
    source: 1,
  },
  {
    roman: 'IV',
    title: 'Beyond the mountains',
    date: '1558',
    ids: [14, 27, 35, 15, 28, 36, 17],
    history:
      'Chiang Mai was a capital of Lan Na, a kingdom with its own political and religious traditions. In 1558 the city came under the control of Bayinnaung of Toungoo.',
    source: 2,
  },
  {
    roman: 'V',
    title: 'The war of the white elephants',
    date: '1563–1569',
    ids: [19, 37, 20, 21, 22, 38, 23],
    history:
      'Ayutthaya submitted to Bayinnaung in 1564. Resistance resumed and his forces took the city again in 1569. The sack of the city and the displacement of families were part of the human cost of the war.',
    source: 1,
  },
  {
    roman: 'VI',
    title: 'The burden of empire',
    date: '1569–1581',
    ids: [39, 40, 41, 42, 43, 44, 45],
    history:
      'In Lan Xang, resistance continued even after invading armies reached Vientiane. A distant court could take a city more easily than it could keep roads open and garrisons supplied.',
    source: 3,
  },
]
export const sources = [
  {
    label: 'Victor Lieberman · Comparative Studies in Society and History',
    detail: 'Ethnic Hatred and Universal Benevolence, section on the Toungoo kings',
    href: 'https://www.cambridge.org/core/journals/comparative-studies-in-society-and-history/article/ethnic-hatred-and-universal-benevolence-ethnicity-and-loyalty-in-precolonial-myanmar-and-britain/0F96BB022327E8D95C5A280E320FC503',
  },
  {
    label: 'Donald M. Seekins · Historical Dictionary of Burma (Myanmar)',
    detail: '“Bayinnaung, King”, p. 108',
    href: 'https://ndl.ethernet.edu.et/bitstream/123456789/54155/1/61.pdf.pdf#page=142',
  },
  {
    label: 'UNESCO World Heritage Centre · Chiang Mai',
    detail: 'Monuments, Sites and Cultural Landscape of Chiang Mai, Capital of Lanna',
    href: 'https://whc.unesco.org/en/tentativelists/6003',
  },
  {
    label: 'EBSCO Research Starters · Burmese-Laotian Wars',
    detail: 'Lan Xang and the campaigns of Bayinnaung',
    href: 'https://www.ebsco.com/research-starters/history/burmese-laotian-wars/',
  },
]
export const actOf = (id: number) => acts.findIndex((a) => a.ids.includes(id))
export const artRegion = (m: number) => (m >= 53 && m <= 59 ? 3 : m >= 46 && m <= 52 ? 4 : actOf(m))
export const era = (id: number) =>
  (
    ({
      24: 3,
      25: 10,
      26: 11,
      27: 14,
      29: 1,
      30: 3,
      31: 5,
      32: 7,
      33: 10,
      34: 11,
      35: 14,
      36: 15,
      37: 19,
      38: 22,
      28: 15,
    }) as Record<number, number>
  )[id] ?? id
export const extra: Record<number, string> = tactical
export const fieldType = (m: number) =>
  [3, 8, 19, 23, 24, 28, 30, 36, 44].includes(m)
    ? 'Estuary'
    : [12, 14, 17, 27, 34, 35, 40, 43].includes(m)
      ? 'Mountain pass'
      : [7, 10, 25, 29, 33, 39, 41].includes(m)
        ? 'River bend'
        : [4, 9, 11, 15, 20, 26, 32, 38, 45].includes(m)
          ? 'Walled capital'
          : 'Floodplain'
export const weather = (m: number, l: number) =>
  (m * 2 + l) % 5 === 0 ? 'Monsoon' : fieldType(m) === 'Estuary' ? 'Open water' : 'Clear'
export const conditions = (m: number, l: number) =>
  weather(m, l) === 'Monsoon'
    ? 'Monsoon · ranged companies lose one hex of reach.'
    : weather(m, l) === 'Open water'
      ? 'Open water · warships gain one hex of reach.'
      : 'Clear · standard weapon ranges.'
