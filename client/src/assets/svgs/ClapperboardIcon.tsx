/*************************************************
 * CineCircle
 * ClapperboardIcon.tsx
 * Created by Sarankumar on 14/12/2024
 * Copyright ©
 *************************************************/

type Props = {
  width?: number;
  height?: number;
  color?: string;
};

export function ClapperboardIcon({ width = 24, height = 24, color = "#000" }: Props) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M4 11v8a2 2 0 002 2h12a2 2 0 002-2v-8M4 11V8a2 2 0 012-2h12a2 2 0 012 2v3M4 11h16M15 6l-3 5M12 6l-3 5M9 6L6 11"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
