import { PLUG_TYPES } from '../data/plugTypes';

/** Heimatland Schweiz: Typ J (Typ C passt ebenfalls in Schweizer Steckdosen). */
export const HOME_COUNTRY = 'CH';
export const HOME_PLUG = 'J';

/** Steckdosen, in die ein Euro-Stecker (Typ C) passt. */
export const EURO_PLUG_COMPATIBLE = ['C', 'E', 'F', 'H', 'J', 'K', 'L', 'N'];

export interface PlugAdvice {
  known: boolean;
  types: string[];
  /** Schweizer Stecker (Typ J) passt nicht → Adapter nötig */
  needsAdapter: boolean;
  /** Steckertyp(en) für den Reiseadapter, z. B. ["G"] oder ["E", "F"] */
  adapterTypes: string[];
  adapterName: string | null;
  euroPlugFits: boolean;
}

export function plugTypesFor(countryCode: string): string[] {
  return PLUG_TYPES[countryCode.toUpperCase()] ?? [];
}

export function adapterAdvice(countryCode: string): PlugAdvice {
  const types = plugTypesFor(countryCode);
  if (types.length === 0) {
    return { known: false, types, needsAdapter: false, adapterTypes: [], adapterName: null, euroPlugFits: false };
  }
  const needsAdapter = !types.includes(HOME_PLUG);
  // Typ C ist nur zweipolig – gibt es «grössere» Typen, deckt ein Adapter für diese mehr ab.
  const withoutC = types.filter((t) => t !== 'C');
  const adapterTypes = needsAdapter ? (withoutC.length > 0 ? withoutC : types) : [];
  return {
    known: true,
    types,
    needsAdapter,
    adapterTypes,
    adapterName: needsAdapter ? `Reiseadapter Typ ${adapterTypes.join('/')}` : null,
    euroPlugFits: types.some((t) => EURO_PLUG_COMPATIBLE.includes(t)),
  };
}
