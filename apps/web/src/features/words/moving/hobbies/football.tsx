/** A football of radius 5 around the point 0. */
export function Football() {
  return (
    <>
      <circle r="5" fill="#ffffff" stroke="#33425c" strokeWidth=".9" />
      <path
        d="M0 -2.300L2.200 -.7L1.400 1.900H-1.400L-2.200 -.7ZM-1.700 -4.700L0 -3.700L1.700 -4.700ZM4.700 -1.600L3.700 0L4.300 2.300ZM-4.700 -1.600L-3.700 0L-4.300 2.300ZM-2.600 4.200L-1.900 3.100L-.6 4.900ZM2.600 4.200L1.900 3.100L.6 4.900Z"
        fill="#33425c"
      />
    </>
  );
}
