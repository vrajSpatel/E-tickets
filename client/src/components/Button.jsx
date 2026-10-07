const variants = {
  primary: 'bg-accent-600 text-white hover:bg-accent-700',
  secondary: 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-100',
};

// The button look as a class string, so a <Link> can look like a button too:
//   <Link to="/organizer/events/new" className={buttonClass()}>New event</Link>
export function buttonClass(variant = 'primary', className = '') {
  return `inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium
    transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500
    focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60
    ${variants[variant]} ${className}`;
}

export default function Button({ variant = 'primary', className = '', ...props }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}
