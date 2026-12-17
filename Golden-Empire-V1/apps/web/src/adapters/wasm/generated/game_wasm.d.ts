/* tslint:disable */
/* eslint-disable */
export class BattleSession {
  free(): void;
  [Symbol.dispose](): void;
  constructor();
  view(): string;
  dispatch(raw: string): string;
  save(): string;
  load(raw: string): boolean;
}
export class Game {
  free(): void;
  [Symbol.dispose](): void;
  constructor();
  view(): string;
  dispatch(raw: string): string;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly __wbg_battlesession_free: (a: number, b: number) => void;
  readonly battlesession_new: () => number;
  readonly battlesession_view: (a: number, b: number) => void;
  readonly battlesession_dispatch: (a: number, b: number, c: number, d: number) => void;
  readonly battlesession_save: (a: number, b: number) => void;
  readonly battlesession_load: (a: number, b: number, c: number) => number;
  readonly __wbg_game_free: (a: number, b: number) => void;
  readonly game_new: () => number;
  readonly game_view: (a: number, b: number) => void;
  readonly game_dispatch: (a: number, b: number, c: number, d: number) => void;
  readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
  readonly __wbindgen_export: (a: number, b: number, c: number) => void;
  readonly __wbindgen_export2: (a: number, b: number) => number;
  readonly __wbindgen_export3: (a: number, b: number, c: number, d: number) => number;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;
/**
* Instantiates the given `module`, which can either be bytes or
* a precompiled `WebAssembly.Module`.
*
* @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
*
* @returns {InitOutput}
*/
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
* If `module_or_path` is {RequestInfo} or {URL}, makes a request and
* for everything else, calls `WebAssembly.instantiate` directly.
*
* @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
*
* @returns {Promise<InitOutput>}
*/
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
