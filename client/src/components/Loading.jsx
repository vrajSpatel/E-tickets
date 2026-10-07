export default function Loading({ text = 'Loading…' }) {
  return (
    <p role="status" className="py-12 text-center text-stone-500">
      {text}
    </p>
  );
}
