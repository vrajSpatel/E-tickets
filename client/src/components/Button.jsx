const variants = {
  primary: 'bg-accent-600 text-white hover:bg-accent-700',
  secondary: 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-100',
};

export default function Button({ variant = 'primary', className = '', ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium
        transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500
        focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60
        ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
