/** Radio styled as a button; the real input stays in the DOM for keyboard and screen readers. */
export default function Choice({ name, value, checked, onChange, children }) {
  return (
    <label className="cursor-pointer">
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="peer sr-only" />
      <span className="flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-line bg-white px-4 text-sm font-medium transition-colors duration-200 peer-checked:border-accent peer-checked:bg-sky-50 peer-checked:text-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
        {children}
      </span>
    </label>
  );
}
