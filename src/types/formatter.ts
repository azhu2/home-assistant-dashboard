export interface FormattedValue {
    value: string;
    unit?: string;
    numericValue?: number;
}

/** Formatter reformats an entity value */
export type Formatter<E> = (from: E) => FormattedValue;

export const NoOp: Formatter<any> = (from: any) => ({ value: String(from ?? '') });

const toFiniteNumber = (value: unknown): number | null => {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : null;
     }
     if (typeof value === 'string' && value.trim() !== '') {
        const n = Number(value);
        return Number.isFinite(n) ? n : null;
    }
    return null;
};

/** Scale multiplies a numeric value by a conversion factor and attaches an optional unit */
export const Scale = (factor: number, unit?: string): Formatter<string | number> => (from) => {
    const n = toFiniteNumber(from);
    if (n === null) {
        return { value: String(from) };
    }
    const scaled = n * factor;
    return { value: String(scaled), unit, numericValue: scaled };
};

/** KiBToMbit converts KiB/s to Mbit/s */
export const KiBToMbit = Scale((1024 * 8) / 1_000_000, 'Mbit/s');

/** ToThousands converts a number 12345 to format 12.3k */
export const ToThousands: Formatter<string | number> = (from: string | number) => { const n = toFiniteNumber(from); return { value: n !== null ? `${(n / 1000).toFixed(1)}k` : String(from) }; };

/** WithPrecision sets a fixed number of deciaml digits */
export const WithPrecision = (digits: number): Formatter<string | number | FormattedValue> => (from) => {
  const isObj = typeof from === 'object' && from !== null;
  const raw = isObj ? from.value : from;
  const unit = isObj ? from.unit : undefined;
  const n = toFiniteNumber(raw);
  return n !== null
    ? { value: n.toFixed(digits), unit, numericValue: isObj ? (from.numericValue ?? n) : n }
    : { value: String(raw), unit };
};

/** AbbreviateDuration abbreviates a time to XdYhZm */
export const AbbreviateDuration: Formatter<string> = (from: string) => ({ value: (typeof(from) === 'number' ? `${from}d` : from.replaceAll(/ days?/g, 'd').replaceAll(/ hours?/g, 'h')).replaceAll(/ minutes?/g, 'm') })

/** Pipe chains formatters */
export const Pipe = (...steps: Array<(value: any) => FormattedValue>): Formatter<string | number> => (from) =>
  steps.reduce<FormattedValue>(
    (acc, fn) => {
      const next = fn(acc.unit !== undefined ? acc : acc.value);
      return {
        value: next.value,
        unit: next.unit ?? acc.unit,
        numericValue: next.numericValue ?? acc.numericValue,
      };
    },
    { value: String(from ?? '') },
  );