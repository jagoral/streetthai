export interface ChairProps {
  seat: string;
  frame: string;
  isOld?: boolean;
}

/** It stands with its feet on the point 0, 0. The old one has cracks, and a spider lived under it. */
export function Chair({ seat, frame, isOld = false }: ChairProps) {
  return (
    <>
      <path d="M-9 -20V-3M9 -20V-3" stroke={frame} strokeWidth="4" strokeLinecap="round" />
      <rect x="-16" y="-58" width="32" height="13" rx="4" fill={seat} />
      <rect x="-16" y="-42" width="32" height="8" rx="3" fill={seat} />
      <path d="M-14 -56V-20M14 -56V-20" stroke={frame} strokeWidth="4.5" strokeLinecap="round" />
      <rect x="-19" y="-27" width="38" height="8" rx="3.5" fill={seat} />
      <rect x="-19" y="-22" width="38" height="3.5" rx="1.7" fill={frame} />
      <path d="M-15 -19V-1M15 -19V-1" stroke={seat} strokeWidth="5" strokeLinecap="round" />
      {isOld && (
        <>
          <path
            d="M-15 -53L-8 -52L-5 -54L2 -52M-18 -24L-11 -23L-8 -25L-2 -23.500"
            fill="none"
            stroke="#6f625b"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 -19L0 -3M12 -19L-6 -13M12 -19L11 -2M5 -16.500Q4.500 -11 11.500 -11M-1 -14.500Q-1 -6 11 -6"
            fill="none"
            stroke="#8e98a6"
            strokeWidth="1.1"
            className="old-web"
          />
        </>
      )}
    </>
  );
}
