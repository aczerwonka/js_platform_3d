// Mapa: wyspy światów połączone mostami, na każdej trzy bramy do poziomów. Brama (gate) znika po odblokowaniu świata.
const isle = (w, th) => [
  [5, 9, { x: w === 1 ? 0 : 8, th, t: 'bridge', gate: w === 1 ? 0 : w }, ['line', 0, 4, 2]],
  [24, 16, { x: w === 1 ? 0 : -8, th, world: w }, ['drzwi', -8.5, 7, `${w}-1`], ['drzwi', -3.5, 10.5, `${w}-2`], ['drzwi', 1.5, 7, `${w}-3`]],
];
export default { id: 'hub', name: 'Mapa', theme: 'laka', parts: [
  [14, 10, {}, ['znak', -4, 5, 'ruch'], ['line', 0, 5, 2]],
  ...isle(1, 'laka'), ...isle(2, 'plaza'), ...isle(3, 'lod'), ...isle(4, 'cukier'), ...isle(5, 'chmury'), ...isle(6, 'wulkan'),
] };
