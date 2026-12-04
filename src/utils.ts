class AssertionError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export function isMultipleOf(n1: number, n2: number): boolean {
  return n1 % n2 === 0;
}

export function assert(condition: any) {
  if (!condition)
    throw new AssertionError(
      `Assertion Error: Assertion failed for condition ${condition}`,
    );
}

export function match<T extends string | number | symbol, U>(
  value: Partial<T>,
  cases: Record<T, () => U>,
  def?: () => U,
): U {
  for (const pattern in cases) {
    if (pattern === value) return cases[pattern]();
  }

  if (def !== undefined) return def();
  throw new Error(`Could not find any match for value ${String(value)}`);
}

export function* enumerate<T, U>(iter: T[], iter2: U[]) {
  for (let i = 0; i < Math.max(iter.length, iter2.length); i++) {
    yield [iter[i], iter2[i]];
  }
}

export function compare<T>(v1: T, v2: T): boolean {
  if (Array.isArray(v1)) {
    assert(Array.isArray(v2));
    if ((v1 as []).length !== (v2 as []).length) return false;
    for (const [vl1, vl2] of enumerate(v1 as [], v2 as [])) {
      if (vl1 !== vl2) return false;
    }
  } else if (typeof v1 === "object") {
    assert(typeof v2 === "object");
    const entries = Object.entries(v1 as object);
    const v2entries = Object.entries(v2 as object);

    if (entries.length !== v2entries.length) return false;

    // Compare keys
    for (const [vl1, vl2] of enumerate(
      entries.map((ent) => ent[0]),
      v2entries.map((ent) => ent[0]),
    )) {
      if (vl1 !== vl2) return false;
    }

    // Compare values
    for (const [vl1, vl2] of enumerate(
      entries.map((ent) => ent[1]),
      v2entries.map((ent) => ent[1]),
    )) {
      if (typeof vl1 === "object" || typeof vl2 === "object") {
        if (typeof vl2 !== "object" || typeof vl1 !== "object") return false;

        if (!compare(vl1, vl2)) return false;
      } else if (vl1 !== vl2) return false;
    }
  }

  return true;
}

export function Trick<T, U = any>(vl: U) {
  return vl as unknown as T;
}

export const emptyImage = new Image();

export function flattenObject(obj: object): string[] {
  const flattened = [];

  for (const key in obj) {
    const val = obj[key as keyof typeof obj];
    if (Array.isArray(val)) flattened.push(...(val as string[]));
    else if (typeof val === "object") flattened.push(...flattenObject(val));
    else flattened.push(val);
  }

  return flattened;
}

export const $id = (element: string) => document.getElementById(element);

export function capitalizeFirstLetter(s: string): string {
  assert(s.length);

  return s[0]!.toUpperCase() + s.substring(1);
}

export type ChessSounds =
  | "click"
  | "move-self"
  | "promote"
  | "notify"
  | "capture"
  | "castle"
  | "game-end"
  | "game-start"
  | "move-check";

const Volume: Record<ChessSounds, number> = Object.freeze({
  click: 0.3,
  "game-start": 0.6,
  "game-end": 0.8,
  "move-self": 0.8,
  "move-check": 0.8,
  capture: 0.8,
  promote: 0.6,
  notify: 0.3,
  castle: 0.8,
});

export function playSound(s: ChessSounds): Promise<void> {
  const sound = new Audio(`../assets/sounds/${s}.mp3`);
  sound.volume = Volume[s];
  return sound.play();
}

const localStorageKeys = {
  settings: "zardalt_chess_settings",
} as const;

export function setToStorage(
  key: keyof typeof localStorageKeys,
  value: unknown,
) {
  localStorage.setItem(localStorageKeys[key], JSON.stringify(value));
}

export function getFromStorage<T>(
  key: keyof typeof localStorageKeys,
  defaultItem: T,
): T {
  const item = localStorage.getItem(localStorageKeys[key]);

  if (!item) return defaultItem;

  try {
    return JSON.parse(item);
  } catch {
    return defaultItem;
  }
}

export function dbg<T>(value: T, name?: string) {
  console.log(name ? name + ":" : "", value);
  return value;
}
