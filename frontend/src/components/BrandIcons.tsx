interface IconProps {
  className?: string;
}

/** Official WhatsApp vector brand mark */
export function WhatsAppLogo({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.031 2C6.51 2 2.02 6.49 2.02 12.01c0 1.763.462 3.485 1.339 5.002L2 22l5.125-1.344a9.975 9.975 0 0 0 4.906 1.287h.004c5.52 0 10.011-4.49 10.011-10.01C22.046 6.412 17.552 2 12.031 2Zm5.822 14.178c-.246.693-1.434 1.326-1.99 1.409-.51.076-1.157.108-1.868-.118-.432-.137-.987-.32-1.696-.626-2.982-1.288-4.93-4.294-5.078-4.492-.149-.198-1.21-1.61-1.21-3.071 0-1.462.765-2.18 1.037-2.478.272-.298.594-.372.792-.372.198 0 .396.002.569.01.183.009.428-.07.669.51.247.595.842 2.056.916 2.205.074.149.124.322.025.52-.099.198-.149.322-.297.495-.149.173-.313.387-.446.52-.149.148-.304.31-.13.607.173.298.77 1.27 1.653 2.057 1.135 1.012 2.092 1.326 2.39 1.475.297.148.471.124.644-.074.173-.198.743-.867.941-1.164.198-.298.396-.248.669-.149.272.099 1.734.818 2.031.967.298.149.496.223.569.347.075.124.075.718-.171 1.412Z" />
    </svg>
  );
}

/** MandiLens geometric brand emblem */
export function MandiLensLogo({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 23V10L11.5 17L17 10V23"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 10V23H26.5"
        stroke="#f0cb63"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
