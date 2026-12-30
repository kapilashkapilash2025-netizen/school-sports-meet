const PATHS = {
  dashboard: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  students: "M2 8l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 8v6",
  houses: "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",
  events: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5",
  participants: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 7M18 15c2.5.6 4 2.7 4 6",
  results: "M9 4h6v3H9zM7 5H5v16h14V5h-2M8 14l3 3 5-6",
  leaderboard: "M7 4h10v6a5 5 0 01-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 15v4M8 21h8",
  users: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6",
  admin: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5",
  theme: "M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z",
  menu: "M4 6h16M4 12h16M4 18h16"
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
