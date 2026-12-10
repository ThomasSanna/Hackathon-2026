import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

type Common = {
  name: string;
  /** Defaults to the name; needed when one page shows several forms with the same field. */
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  /** Shown next to the label of fields that may stay empty, e.g. "optional". */
  optionalLabel?: string;
};

const control =
  "mt-2 block w-full rounded-xl border-2 border-text-body bg-bg-main px-4 py-3 text-lg text-text-dark aria-invalid:border-danger aria-invalid:bg-danger-light/40";

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function Label({ id, label, optionalLabel }: { id: string } & Pick<Common, "label" | "optionalLabel">) {
  return (
    <label htmlFor={id} className="block text-lg font-semibold text-text-dark">
      {label}
      {optionalLabel && <span className="font-normal"> ({optionalLabel})</span>}
    </label>
  );
}

function HintAndError({ id, hint, error }: { id: string } & Pick<Common, "hint" | "error">) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-base">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-base font-semibold text-danger">
          {error}
        </p>
      )}
    </>
  );
}

export function TextField({
  name,
  id = name,
  label,
  hint,
  error,
  optionalLabel,
  ...input
}: Common & Omit<InputHTMLAttributes<HTMLInputElement>, "name">) {
  return (
    <div>
      <Label id={id} label={label} optionalLabel={optionalLabel} />
      <HintAndError id={id} hint={hint} error={error} />
      <input
        id={id}
        name={name}
        required={!optionalLabel}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={control}
        {...input}
      />
    </div>
  );
}

export function TextArea({
  name,
  id = name,
  label,
  hint,
  error,
  optionalLabel,
  ...textarea
}: Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name">) {
  return (
    <div>
      <Label id={id} label={label} optionalLabel={optionalLabel} />
      <HintAndError id={id} hint={hint} error={error} />
      <textarea
        id={id}
        name={name}
        rows={4}
        required={!optionalLabel}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={control}
        {...textarea}
      />
    </div>
  );
}

export type Option = { value: string; label: string };

export function SelectField({
  name,
  id = name,
  label,
  hint,
  error,
  optionalLabel,
  options,
  ...select
}: Common & { options: Option[] } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name">) {
  return (
    <div>
      <Label id={id} label={label} optionalLabel={optionalLabel} />
      <HintAndError id={id} hint={hint} error={error} />
      <select
        id={id}
        name={name}
        required={!optionalLabel}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={control}
        {...select}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CheckboxField({
  name,
  id = name,
  label,
  hint,
  error,
  ...input
}: Omit<Common, "optionalLabel"> & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "type">) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          id={id}
          name={name}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className="mt-1 size-7 shrink-0 accent-primary"
          {...input}
        />
        <label htmlFor={id} className="text-lg text-text-dark">
          {label}
        </label>
      </div>
      <HintAndError id={id} hint={hint} error={error} />
    </div>
  );
}

/** A group of related fields, announced with its title by screen readers. */
export function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-6 rounded-2xl border-2 border-secondary p-5">
      <legend className="px-2 text-xl font-bold text-text-dark">{legend}</legend>
      {children}
    </fieldset>
  );
}

/** Invisible to people, filled in by spam robots: the API ignores such submissions. */
export function Honeypot({ label }: { label: string }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label htmlFor="fax_number">{label}</label>
      <input id="fax_number" name="fax_number" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}
