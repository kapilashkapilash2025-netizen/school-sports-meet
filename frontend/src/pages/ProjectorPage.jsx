import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import Confetti from "../components/Confetti";
import { drumRoll, fanfare } from "../utils/ceremonySound";
import { houseClass } from "../utils/house";

const SCHOOL_NAME = "Vavuniya Vipulanantha College";
const YEAR = 2026;
const EVENTS_PER_SLIDE = 6;

function ordinal(position) {
  return ["1st", "2nd", "3rd"][position - 1] || `${position}th`;
}

// Houses with equal points share one place (1st, 1st, 3rd ...).
function groupByPlace(rows) {
  const sorted = [...rows].sort((a, b) => Number(b.total_points) - Number(a.total_points));
  const groups = [];
  sorted.forEach((row, index) => {
    const points = Number(row.total_points);
    const last = groups[groups.length - 1];
    if (last && last.points === points) last.houses.push(row);
    else groups.push({ place: index + 1, points, houses: [row] });
  });
  return groups;
}

// The order of the show: lowest place first, a "final two" slide, the champion, then the summary.
function buildScenes(groups, events) {
  const scenes = [{ type: "intro" }];
  if (groups.length === 0) return scenes;

  const finalTwo =
    groups.length >= 2 && groups[0].houses.length === 1 && groups[1].houses.length === 1;

  for (let i = groups.length - 1; i >= (finalTwo ? 2 : 1); i -= 1) {
    scenes.push({ type: "place", group: groups[i] });
  }
  if (finalTwo) scenes.push({ type: "duel", houses: [groups[0].houses[0], groups[1].houses[0]] });
  scenes.push({ type: "champion", group: groups[0] });
  scenes.push({ type: "standings" });

  for (let i = 0; i < events.length; i += EVENTS_PER_SLIDE) {
    scenes.push({
      type: "events",
      rows: events.slice(i, i + EVENTS_PER_SLIDE),
      page: i / EVENTS_PER_SLIDE + 1,
      pages: Math.ceil(events.length / EVENTS_PER_SLIDE)
    });
  }
  return scenes;
}

function CountUp({ value }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / 1600, 1);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return shown;
}

export default function ProjectorPage() {
  const navigate = useNavigate();
  const [live, setLive] = useState({ rows: [], events: [] });
  const [snapshot, setSnapshot] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [sceneIndex, setSceneIndex] = useState(0);
  const [countdown, setCountdown] = useState(null);
  const [blackout, setBlackout] = useState(false);
  const [muted, setMuted] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const stopSound = useRef(() => {});
  const hideTimer = useRef(null);

  const data = snapshot || live;
  const groups = useMemo(() => groupByPlace(data.rows), [data.rows]);
  const scenes = useMemo(() => buildScenes(groups, data.events), [groups, data.events]);
  const scene = scenes[Math.min(sceneIndex, scenes.length - 1)];
  const hasPoints = groups.some((group) => group.points > 0);

  // Keep the figures fresh until the show starts; after that they are frozen.
  useEffect(() => {
    if (snapshot) return undefined;
    let active = true;
    const load = async () => {
      try {
        const [board, breakdown] = await Promise.all([
          api.get("/leaderboard"),
          api.get("/leaderboard/event-breakdown")
        ]);
        if (!active) return;
        setLive({ rows: board.data, events: Array.isArray(breakdown.data) ? breakdown.data : [] });
        setLoadError("");
      } catch {
        if (active) setLoadError("Cannot reach the server. Check the connection before you start.");
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [snapshot]);

  const show = useCallback((index) => {
    stopSound.current();
    setSceneIndex(index);
  }, []);

  const next = useCallback(() => {
    if (countdown !== null || blackout || !hasPoints) return;
    const target = sceneIndex + 1;
    if (target >= scenes.length) return;
    if (!snapshot) setSnapshot(live);

    const type = scenes[target].type;
    if (type === "place" || type === "champion") {
      const from = type === "champion" ? 5 : 3;
      stopSound.current();
      if (!muted) stopSound.current = drumRoll(from);
      setCountdown({ value: from, target });
      return;
    }
    show(target);
  }, [countdown, blackout, hasPoints, sceneIndex, scenes, snapshot, live, muted, show]);

  const back = useCallback(() => {
    if (blackout) return;
    stopSound.current();
    if (countdown !== null) {
      setCountdown(null);
      return;
    }
    setSceneIndex((index) => Math.max(index - 1, 0));
  }, [blackout, countdown]);

  const restart = useCallback(() => {
    stopSound.current();
    setCountdown(null);
    setSceneIndex(0);
    setSnapshot(null);
  }, []);

  useEffect(() => {
    if (countdown === null) return undefined;
    const timer = setTimeout(() => {
      if (countdown.value > 1) {
        setCountdown({ ...countdown, value: countdown.value - 1 });
        return;
      }
      setCountdown(null);
      show(countdown.target);
      if (!muted) stopSound.current = fanfare(scenes[countdown.target].type === "champion");
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, muted, scenes, show]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.();
  }, []);

  // Keyboard and presentation clickers (which send PageDown, PageUp and ".").
  useEffect(() => {
    const onKey = (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if ([" ", "enter", "arrowright", "pagedown"].includes(key)) {
        event.preventDefault();
        next();
      } else if (["arrowleft", "pageup", "backspace"].includes(key)) {
        event.preventDefault();
        back();
      } else if (key === "b" || key === ".") {
        setBlackout((value) => !value);
      } else if (key === "f") {
        toggleFullscreen();
      } else if (key === "m") {
        stopSound.current();
        setMuted((value) => !value);
      } else if (key === "r") {
        restart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back, restart, toggleFullscreen]);

  // Hide the buttons and mouse pointer when the mouse is not moving.
  useEffect(() => {
    const wake = () => {
      setControlsVisible(true);
      clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setControlsVisible(false), 3000);
    };
    wake();
    window.addEventListener("mousemove", wake);
    return () => {
      window.removeEventListener("mousemove", wake);
      clearTimeout(hideTimer.current);
      stopSound.current();
    };
  }, []);

  // A clicked button must not keep focus, or the space bar would press it again.
  const press = (action) => (event) => {
    event.currentTarget.blur();
    action();
  };

  const revealedSoFar = scenes
    .slice(0, sceneIndex + 1)
    .filter((item) => item.type === "place")
    .map((item) => item.group);

  return (
    <div className={`cer ${controlsVisible ? "" : "cer-idle"}`}>
      <div className="cer-beams" aria-hidden="true">
        <i /><i /><i /><i />
      </div>

      {scene.type !== "intro" && (
        <header className="cer-top">
          <img src="/assets/logo.png.jpg" alt="" />
          <span>{SCHOOL_NAME} · Sports Meet {YEAR}</span>
        </header>
      )}

      <main className="cer-stage" key={countdown ? "countdown" : sceneIndex}>
        {countdown ? (
          <div className="cer-countdown">
            <p>
              {scenes[countdown.target].type === "champion"
                ? "And the champions are..."
                : `${ordinal(scenes[countdown.target].group.place)} place goes to...`}
            </p>
            <div key={countdown.value} className="cer-number">{countdown.value}</div>
          </div>
        ) : scene.type === "intro" ? (
          <div className="cer-intro">
            <img src="/assets/logo.png.jpg" alt={`${SCHOOL_NAME} logo`} className="cer-crest" />
            <h1>{SCHOOL_NAME}</h1>
            <h2>Annual Sports Meet {YEAR}</h2>
            <p className="cer-tag">Final Results</p>
            <div className="cer-house-strip">
              {["house-red", "house-yellow", "house-green", "house-blue"].map((tone) => (
                <i key={tone} className={tone} />
              ))}
            </div>
          </div>
        ) : scene.type === "place" ? (
          <div className="cer-reveal">
            <p className="cer-tag">{ordinal(scene.group.place)} Place</p>
            <div className="cer-cards">
              {scene.group.houses.map((house) => (
                <article key={house.id} className={`cer-card ${houseClass(house.house_name)}`}>
                  <h2>{house.house_name}</h2>
                  <strong><CountUp value={scene.group.points} /></strong>
                  <span>points</span>
                </article>
              ))}
            </div>
          </div>
        ) : scene.type === "duel" ? (
          <div className="cer-reveal">
            <p className="cer-tag">The Final Two</p>
            <div className="cer-duel">
              {/* Alphabetical, so the order on screen does not give the winner away. */}
              {[...scene.houses]
                .sort((a, b) => a.house_name.localeCompare(b.house_name))
                .map((house) => (
                  <article key={house.id} className={`cer-card ${houseClass(house.house_name)}`}>
                    <h2>{house.house_name}</h2>
                    <strong>?</strong>
                    <span>points</span>
                  </article>
                ))}
              <b>VS</b>
            </div>
          </div>
        ) : scene.type === "champion" ? (
          <div className="cer-reveal cer-champion">
            <div className="cer-trophy" aria-hidden="true">🏆</div>
            <p className="cer-tag">
              {scene.group.houses.length > 1 ? "Joint Champions" : "Champions"} {YEAR}
            </p>
            <div className="cer-cards">
              {scene.group.houses.map((house) => (
                <article key={house.id} className={`cer-card ${houseClass(house.house_name)}`}>
                  <h2>{house.house_name}</h2>
                  <strong><CountUp value={scene.group.points} /></strong>
                  <span>points</span>
                </article>
              ))}
            </div>
          </div>
        ) : scene.type === "standings" ? (
          <div className="cer-standings">
            <p className="cer-tag">Final Standings</p>
            <ol>
              {groups.flatMap((group) =>
                group.houses.map((house) => (
                  <li key={house.id} className={houseClass(house.house_name)}>
                    <b>{ordinal(group.place)}</b>
                    <span>{house.house_name}</span>
                    <i style={{ "--share": group.points / groups[0].points }} />
                    <strong>{group.points}</strong>
                  </li>
                ))
              )}
            </ol>
            <p className="cer-thanks">Congratulations to all four houses!</p>
          </div>
        ) : (
          <div className="cer-events">
            <p className="cer-tag">
              Group &amp; Chart Event Points {scene.pages > 1 ? `(${scene.page}/${scene.pages})` : ""}
            </p>
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  {scene.rows[0].houses.map((house) => (
                    <th key={house.house_id} className={houseClass(house.house_name)}>
                      {house.house_name.replace(/\s*house$/i, "")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scene.rows.map((row) => (
                  <tr key={row.event_id}>
                    <td>{row.event_name}</td>
                    {row.houses.map((house) => (
                      <td key={house.house_id}>{house.points}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {!countdown && (scene.type === "place" || scene.type === "duel") && (
        <footer className="cer-ribbon">
          {revealedSoFar
            .filter((group) => group !== scene.group)
            .flatMap((group) =>
              group.houses.map((house) => (
                <span key={house.id} className={houseClass(house.house_name)}>
                  {ordinal(group.place)} · {house.house_name} · {group.points}
                </span>
              ))
            )}
        </footer>
      )}

      {!countdown && scene.type === "champion" && <Confetti />}

      <nav className="cer-controls">
        {(loadError || (!hasPoints && sceneIndex === 0)) && (
          <p>{loadError || "No points have been entered yet."}</p>
        )}
        <div>
          <button type="button" onClick={press(() => navigate("/results"))}>Exit</button>
          <button type="button" onClick={press(restart)}>Restart (R)</button>
          <button type="button" onClick={press(back)} disabled={sceneIndex === 0 && !countdown}>Back (←)</button>
          <button type="button" className="primary" onClick={press(next)} disabled={!hasPoints || countdown !== null || sceneIndex >= scenes.length - 1}>
            {sceneIndex === 0 ? "Start Ceremony (Space)" : "Next (Space)"}
          </button>
          <button type="button" onClick={press(toggleFullscreen)}>Full Screen (F)</button>
          <button type="button" onClick={press(() => setMuted((value) => !value))}>{muted ? "Sound Off (M)" : "Sound On (M)"}</button>
          <button type="button" onClick={press(() => setBlackout(true))}>Black Screen (B)</button>
        </div>
      </nav>

      {blackout && <button type="button" className="cer-blackout" aria-label="Show the screen again" onClick={() => setBlackout(false)} />}
    </div>
  );
}
