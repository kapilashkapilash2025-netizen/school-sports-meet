import { houseClass } from "../utils/house";

export default function HouseRace({ rows }) {
  const top = Math.max(1, ...rows.map((row) => Number(row.total_points)));
  const started = rows.some((row) => Number(row.total_points) > 0);

  return (
    <div className="race">
      {rows.map((row) => (
        <div key={row.id} className={`race-row ${houseClass(row.house_name)}`}>
          <span className="race-rank">{started ? row.rank : "-"}</span>
          <div>
            <strong>{row.house_name}</strong>
            <div className="race-track">
              <div className="race-fill" style={{ width: `${(Number(row.total_points) / top) * 100}%` }} />
            </div>
          </div>
          <strong>{row.total_points} pts</strong>
        </div>
      ))}
    </div>
  );
}
