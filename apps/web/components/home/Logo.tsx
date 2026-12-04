// Four petals around a green center, from the mockup
export function Logo() {
  return (
    <div aria-hidden="true" className="relative size-7.5">
      <span className="absolute top-0 left-2.25 size-3 rounded-full bg-coral" />
      <span className="absolute top-2.25 left-4.5 size-3 rounded-full bg-pink" />
      <span className="absolute top-4.5 left-2.25 size-3 rounded-full bg-coral" />
      <span className="absolute top-2.25 left-0 size-3 rounded-full bg-pink" />
      <span className="absolute top-2.75 left-2.75 size-2 rounded-full bg-festival" />
    </div>
  );
}
