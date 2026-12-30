import HouseRace from "../components/HouseRace";
import { houseClass } from "../utils/house";
import { useEffect, useState } from "react";
import api from "../api/client";

export default function LeaderboardPage() {
  const [rows, setRows] = useState([]);

  const load = async () => {
    const { data } = await api.get("/leaderboard");
    setRows(data);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div>
      <div className="page-head page-head-row">
        <h2>House Leaderboard</h2>
      </div>

      <div className="leaderboard-cards">
        {rows.map((row) => (
          <article key={row.id} className={`lb-card ${houseClass(row.house_name)} ${row.rank === 1 && Number(row.total_points) > 0 ? "champion" : ""}`}>
            <p>{Number(row.total_points) > 0 ? `Place ${row.rank}` : "Not ranked yet"}</p>
            <h3>{row.house_name}</h3>
            <strong>{row.total_points}</strong>
            <span className="muted">points</span>
          </article>
        ))}
      </div>

      <section className="card">
        <h3>Championship Race</h3>
        <HouseRace rows={rows} />
      </section>
    </div>
  );
}
