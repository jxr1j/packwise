/**
 * Steckertypen nach Land (ISO 3166-1 alpha-2 → Typen A–O).
 *
 * Quelle: IEC – International Electrotechnical Commission, «World Plugs»
 * https://www.iec.ch/world-plugs (Übersicht der Stecker- und Steckdosentypen je Land).
 * Abgeglichen mit Wikipedia, «Mains electricity by country».
 * Hinweis: Die Tabelle wurde nach diesen Quellen zusammengestellt; vor Ort können ältere
 * oder zusätzliche Steckdosen vorkommen.
 */
export const PLUG_TYPES: Record<string, string[]> = {
  // Europa
  AD: ['C', 'F'], AL: ['C', 'F'], AT: ['C', 'F'], AX: ['C', 'F'], BA: ['C', 'F'], BE: ['C', 'E'], BG: ['C', 'F'],
  BY: ['C', 'F'], CH: ['C', 'J'], CY: ['G'], CZ: ['C', 'E'], DE: ['C', 'F'], DK: ['C', 'E', 'F', 'K'], EE: ['C', 'F'],
  ES: ['C', 'F'], FI: ['C', 'F'], FO: ['C', 'E', 'F', 'K'], FR: ['C', 'E'], GB: ['G'], GG: ['G'], GI: ['C', 'G'],
  GL: ['C', 'E', 'F', 'K'], GR: ['C', 'F'], HR: ['C', 'F'], HU: ['C', 'F'], IE: ['G'], IM: ['C', 'G'], IS: ['C', 'F'],
  IT: ['C', 'F', 'L'], JE: ['G'], LI: ['C', 'J'], LT: ['C', 'F'], LU: ['C', 'F'], LV: ['C', 'F'], MC: ['C', 'E', 'F'],
  MD: ['C', 'F'], ME: ['C', 'F'], MK: ['C', 'F'], MT: ['G'], NL: ['C', 'F'], NO: ['C', 'F'], PL: ['C', 'E'],
  PT: ['C', 'F'], RO: ['C', 'F'], RS: ['C', 'F'], RU: ['C', 'F'], SE: ['C', 'F'], SI: ['C', 'F'], SJ: ['C', 'F'],
  SK: ['C', 'E'], SM: ['C', 'F', 'L'], UA: ['C', 'F'], VA: ['C', 'F', 'L'], XK: ['C', 'F'],
  // Naher Osten & Zentralasien
  AE: ['C', 'D', 'G'], AF: ['C', 'F'], AM: ['C', 'F'], AZ: ['C', 'F'], BH: ['G'], GE: ['C', 'F'], IL: ['C', 'H'],
  IQ: ['C', 'D', 'G'], IR: ['C', 'F'], JO: ['B', 'C', 'D', 'F', 'G', 'J'], KG: ['C', 'F'], KW: ['C', 'G'], KZ: ['C', 'F'],
  LB: ['A', 'B', 'C', 'D', 'G'], OM: ['C', 'G'], PS: ['C', 'H'], QA: ['D', 'G'], SA: ['A', 'B', 'G'], SY: ['C', 'E', 'L'],
  TJ: ['C', 'F'], TM: ['B', 'C', 'F'], TR: ['C', 'F'], UZ: ['C', 'F'], YE: ['A', 'D', 'G'],
  // Asien
  BD: ['A', 'C', 'D', 'G', 'K'], BN: ['G'], BT: ['C', 'D', 'G'], CN: ['A', 'C', 'I'], HK: ['G'], ID: ['C', 'F'],
  IN: ['C', 'D', 'M'], JP: ['A', 'B'], KH: ['A', 'C', 'G'], KP: ['A', 'C', 'F'], KR: ['C', 'F'], LA: ['A', 'B', 'C', 'E', 'F'],
  LK: ['D', 'G', 'M'], MM: ['A', 'C', 'D', 'G', 'I'], MN: ['C', 'E'], MO: ['D', 'G'], MV: ['C', 'D', 'G', 'J', 'K', 'L'],
  MY: ['G'], NP: ['C', 'D', 'M'], PH: ['A', 'B', 'C'], PK: ['C', 'D'], SG: ['G'], TH: ['A', 'B', 'C', 'O'],
  TL: ['C', 'E', 'F', 'I'], TW: ['A', 'B'], VN: ['A', 'C', 'F'],
  // Afrika
  AO: ['C', 'F'], BF: ['C', 'E'], BI: ['C', 'E'], BJ: ['C', 'E'], BW: ['D', 'G'], CD: ['C', 'D', 'E'], CF: ['C', 'E'],
  CG: ['C', 'E'], CI: ['C', 'E'], CM: ['C', 'E'], CV: ['C', 'F'], DJ: ['C', 'E'], DZ: ['C', 'F'], EG: ['C', 'F'],
  EH: ['C', 'E'], ER: ['C', 'L'], ET: ['C', 'E', 'F', 'L'], GA: ['C'], GH: ['D', 'G'], GM: ['G'], GN: ['C', 'F', 'K'],
  GQ: ['C', 'E'], GW: ['C'], KE: ['G'], KM: ['C', 'E'], LR: ['A', 'B', 'C', 'E', 'F'], LS: ['M'], LY: ['C', 'L'],
  MA: ['C', 'E'], MG: ['C', 'D', 'E', 'J', 'K'], ML: ['C', 'E'], MR: ['C'], MU: ['C', 'G'], MW: ['G'], MZ: ['C', 'F', 'M'],
  NA: ['D', 'M'], NE: ['A', 'B', 'C', 'D', 'E', 'F'], NG: ['D', 'G'], RE: ['E'], RW: ['C', 'J'], SC: ['G'], SD: ['C', 'D'],
  SH: ['G'], SL: ['D', 'G'], SN: ['C', 'D', 'E', 'K'], SO: ['C'], SS: ['C', 'D'], ST: ['C', 'F'], SZ: ['M'],
  TD: ['C', 'D', 'E', 'F'], TG: ['C'], TN: ['C', 'E'], TZ: ['D', 'G'], UG: ['G'], YT: ['C', 'E'], ZA: ['C', 'D', 'M', 'N'],
  ZM: ['C', 'D', 'G'], ZW: ['D', 'G'],
  // Amerika & Karibik
  AG: ['A', 'B'], AI: ['A', 'B'], AR: ['C', 'I'], AW: ['A', 'B', 'F'], BB: ['A', 'B'], BL: ['C', 'E'], BM: ['A', 'B'],
  BO: ['A', 'C'], BQ: ['A', 'B', 'C', 'F'], BR: ['C', 'N'], BS: ['A', 'B'], BZ: ['A', 'B', 'G'], CA: ['A', 'B'],
  CL: ['C', 'L'], CO: ['A', 'B'], CR: ['A', 'B'], CU: ['A', 'B', 'C', 'L'], CW: ['A', 'B'], DM: ['D', 'G'], DO: ['A', 'B'],
  EC: ['A', 'B'], FK: ['G'], GD: ['G'], GF: ['C', 'D', 'E'], GP: ['C', 'D', 'E'], GT: ['A', 'B'], GY: ['A', 'B', 'D', 'G'],
  HN: ['A', 'B'], HT: ['A', 'B'], JM: ['A', 'B'], KN: ['D', 'G'], KY: ['A', 'B'], LC: ['G'], MF: ['C', 'E'],
  MQ: ['C', 'D', 'E'], MS: ['A', 'B'], MX: ['A', 'B'], NI: ['A', 'B'], PA: ['A', 'B'], PE: ['A', 'B', 'C'], PM: ['C', 'E'],
  PR: ['A', 'B'], PY: ['C'], SR: ['C', 'F'], SV: ['A', 'B'], SX: ['A', 'B'], TC: ['A', 'B'], TT: ['A', 'B'], US: ['A', 'B'],
  UY: ['C', 'F', 'I', 'L'], VC: ['G'], VE: ['A', 'B'], VG: ['A', 'B'], VI: ['A', 'B'],
  // Ozeanien
  AS: ['A', 'B', 'F', 'I'], AU: ['I'], CK: ['I'], FJ: ['I'], FM: ['A', 'B'], GU: ['A', 'B'], KI: ['I'], MH: ['A', 'B'],
  MP: ['A', 'B'], NC: ['C', 'F'], NF: ['I'], NR: ['I'], NU: ['I'], NZ: ['I'], PF: ['A', 'B', 'E'], PG: ['I'], PW: ['A', 'B'],
  SB: ['G', 'I'], TK: ['I'], TO: ['I'], TV: ['I'], VU: ['I'], WF: ['C', 'E'], WS: ['I'],
};
