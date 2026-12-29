// Longitudinal stations [distance from midships, half beam, rise of rail].
// A narrow keel flares to a hard chine, then a shallow tumblehome at the deck.
export const stations = [
  [-46, 0.55, 12],
  [-39, 5, 6],
  [-30, 9.7, 2],
  [-18, 12, 0.5],
  [0, 12.8, 0],
  [17, 11, 0.65],
  [31, 7, 3],
  [41, 2.75, 7],
  [46, 0.46, 11],
]
export const rails = stations.slice(1).map(([x, w, h], i) => ({ a: stations[i], b: [x, w, h] }))
