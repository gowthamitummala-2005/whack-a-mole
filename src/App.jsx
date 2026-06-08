import { useState, useEffect, useRef } from "react";
import Hole from "./components/Hole";
import ScoreBoard from "./components/ScoreBoard";
import Timer from "./components/Timer";
import "./App.css";

const TOTAL_HOLES = 9;

const THEMES = {
  Dark: {
    bg: "linear-gradient(135deg,#0f172a,#1e293b)",
    card: "#1e293b",
    accent: "#22c55e",
    text: "#ffffff",
  },

  Forest: {
    bg: "linear-gradient(135deg,#064e3b,#14532d)",
    card: "#166534",
    accent: "#84cc16",
    text: "#f0fdf4",
  },

  Ocean: {
    bg: "linear-gradient(135deg,#0c4a6e,#1e40af)",
    card: "#1d4ed8",
    accent: "#38bdf8",
    text: "#eff6ff",
  },

  Sunset: {
    bg: "linear-gradient(135deg,#7c2d12,#dc2626)",
    card: "#b91c1c",
    accent: "#f59e0b",
    text: "#fff7ed",
  },
};


const ACHIEVEMENTS = [
  { id: "first_whack", label: "First Whack",  desc: "Whack your first mole",       check: (s) => s.score >= 1        },
  { id: "combo_3",     label: "Combo x3",     desc: "Get a 3x combo",               check: (s) => s.maxCombo >= 3     },
  { id: "combo_5",     label: "Combo x5",     desc: "Get a 5x combo",               check: (s) => s.maxCombo >= 5     },
  { id: "score_10",    label: "Score 10",     desc: "Score 10 points in one game",  check: (s) => s.score >= 10       },
  { id: "score_20",    label: "Score 20",     desc: "Score 20 points in one game",  check: (s) => s.score >= 20       },
  { id: "score_30",    label: "Score 30",     desc: "Score 30 points in one game",  check: (s) => s.score >= 30       },
  { id: "survived",    label: "Survivor",     desc: "Finish with all 3 lives",      check: (s) => s.lives >= 3        },
  { id: "bomb_dodger", label: "Bomb Dodger",  desc: "Avoid 5 bombs in one game",    check: (s) => s.bombsAvoided >= 5 },
  { id: "accurate",    label: "Sharp Eye",    desc: "Get 80% accuracy in one game", check: (s) => s.accuracy >= 80    },
];

function playSound(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    if (type === "whack") {
      o.frequency.setValueAtTime(520, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.1);
      g.gain.setValueAtTime(0.3, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    } else if (type === "bomb") {
      o.frequency.setValueAtTime(150, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.3);
      g.gain.setValueAtTime(0.4, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    } else if (type === "miss") {
      o.frequency.setValueAtTime(200, ctx.currentTime);
      g.gain.setValueAtTime(0.2, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    } else if (type === "gameover") {
      o.frequency.setValueAtTime(300, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.5);
      g.gain.setValueAtTime(0.3, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    } else if (type === "countdown") {
      o.frequency.setValueAtTime(440, ctx.currentTime);
      g.gain.setValueAtTime(0.3, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    } else if (type === "go") {
      o.frequency.setValueAtTime(880, ctx.currentTime);
      g.gain.setValueAtTime(0.4, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    }
    o.start(ctx.currentTime);
    o.stop(ctx.currentTime + 0.5);
  } catch (e) {}
}

let bgMusicCtx = null;
let bgMusicInterval = null;

function startBgMusic() {
  try {
    stopBgMusic();
    bgMusicCtx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [261, 294, 329, 349, 392, 440, 494, 523];
    let i = 0;
    bgMusicInterval = setInterval(() => {
      if (!bgMusicCtx) return;
      const o = bgMusicCtx.createOscillator();
      const g = bgMusicCtx.createGain();
      o.connect(g);
      g.connect(bgMusicCtx.destination);
      o.frequency.value = notes[i % notes.length];
      o.type = "sine";
      g.gain.setValueAtTime(0.05, bgMusicCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, bgMusicCtx.currentTime + 0.4);
      o.start(bgMusicCtx.currentTime);
      o.stop(bgMusicCtx.currentTime + 0.4);
      i++;
    }, 450);
  } catch (e) {}
}

function stopBgMusic() {
  try {
    if (bgMusicInterval) clearInterval(bgMusicInterval);
    if (bgMusicCtx) { bgMusicCtx.close(); bgMusicCtx = null; }
  } catch (e) {}
}

function getDailyChallenge() {
  const today = new Date().toDateString();
  const seed = today.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const difficulties = ["Easy", "Medium", "Hard"];
  const times = [30, 60, 90];
  return {
    difficulty: difficulties[seed % 3],
    time: times[seed % 3],
    targetScore: 10 + (seed % 20),
    date: today,
  };
}

function App() {
  const [moles, setMoles] = useState(Array(TOTAL_HOLES).fill("empty"));
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [gameTime, setGameTime] = useState(30);
  const [lives, setLives] = useState(3);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [topScores, setTopScores] = useState([]);
  const [difficulty, setDifficulty] = useState("Medium");
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [message, setMessage] = useState("");
  const [screen, setScreen] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [theme, setTheme] = useState("Dark");
  const [unlockedAchievements, setUnlockedAchievements] = useState([]);
  const [newAchievement, setNewAchievement] = useState(null);
  const [bombsAvoided, setBombsAvoided] = useState(0);
  const [showAchievements, setShowAchievements] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [musicOn, setMusicOn] = useState(true);
  const [dailyChallenge] = useState(getDailyChallenge());
  const [dailyMode, setDailyMode] = useState(false);
  const [dailyCompleted, setDailyCompleted] = useState(false);

  const moleTimer = useRef(null);
  const countdownTimer = useRef(null);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const savedRef = useRef(false);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const difficultyRef = useRef("Medium");
  const pausedRef = useRef(false);
  const bombsAvoidedRef = useRef(0);
  const hitsRef = useRef(0);
  const missesRef = useRef(0);
  const gameEndedRef = useRef(false);

  const difficultySettings = {
    Easy:   { 
      interval: 1500,
      duration: 1300 
    },
    Medium: { 
      interval: 1100,
      duration: 900  
    },
    Hard:   {
     interval: 800,  
     duration: 650  
    },
  };

  useEffect(() => {
    document.body.style.background = THEMES[theme].bg;
  }, [theme]);

  const accuracy = hits + misses > 0
    ? Math.round((hits / (hits + misses)) * 100) : 0;

  const checkAchievements = (stats) => {
    ACHIEVEMENTS.forEach((a) => {
      if (!unlockedAchievements.includes(a.id) && a.check(stats)) {
        setUnlockedAchievements((prev) => [...prev, a.id]);
        setNewAchievement(a);
        setTimeout(() => setNewAchievement(null), 3000);
      }
    });
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setAuthError("Please enter username and password!");
      return;
    }
    try {
      const res = await fetch("https://whack-a-mole-production-050b.up.railway.app/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.text();
      if (data === "SUCCESS") {
        setPlayerName(username);
        setAuthError("");
        setScreen("home");
        fetchTopScores();
      } else if (data === "USER_NOT_FOUND") {
        setAuthError("User not found! Please register.");
      } else if (data === "WRONG_PASSWORD") {
        setAuthError("Wrong password! Try again.");
      }
    } catch (error) {
      setAuthError("Server error! Make sure Spring Boot is running.");
    }
  };

  const handleRegister = async () => {
    if (!username.trim() || !password.trim()) {
      setAuthError("Please enthttps://whack-a-mole-production-050b.up.railway.app/userster username and password!");
      return;
    }
    if (password.length < 4) {
      setAuthError("Password must be at least 4 characters!");
      return;
    }
    try {
      const res = await fetch("https://whack-a-mole-production-050b.up.railway.app/users/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.text();
      if (data === "SUCCESS") {
        setAuthSuccess("Registered successfully! Please login.");
        setAuthError("");
        setScreen("login");
        setUsername("");
        setPassword("");
      } else if (data === "USERNAME_EXISTS") {
        setAuthError("Username already exists! Try another.");
      }
    } catch (error) {
      setAuthError("Server error! Make sure Spring Boot is running.");
    }
  };

  const saveScore = async (finalScore) => {
    try {
      await fetch("", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName, score: finalScore })
      });
      fetchTopScores();
    } catch (error) {
      console.log("Error saving score:", error);
    }
  };

  const fetchTopScores = async () => {
    try {
      const res = await fetch("https://whack-a-mole-production-050b.up.railway.app/api/scores/top");
      const data = await res.json();
      setTopScores(data);
    } catch (error) {
      console.log("Error fetching scores:", error);
    }
  };

  const endGame = () => {
    if (gameEndedRef.current) return;
    gameEndedRef.current = true;
    clearInterval(moleTimer.current);
    clearInterval(countdownTimer.current);
    stopBgMusic();
    setRunning(false);
    setGameOver(true);
    setScreen("gameover");
    setMoles(Array(TOTAL_HOLES).fill("empty"));
    playSound("gameover");

    const finalAccuracy = hitsRef.current + missesRef.current > 0
      ? Math.round((hitsRef.current / (hitsRef.current + missesRef.current)) * 100) : 0;

    if (!savedRef.current && scoreRef.current > 0) {
      savedRef.current = true;
      saveScore(scoreRef.current);
      if (scoreRef.current > bestScore) setBestScore(scoreRef.current);
    }

    if (dailyMode && scoreRef.current >= dailyChallenge.targetScore) {
      setDailyCompleted(true);
    }

    checkAchievements({
      score: scoreRef.current,
      maxCombo: maxComboRef.current,
      lives: livesRef.current,
      bombsAvoided: bombsAvoidedRef.current,
      accuracy: finalAccuracy,
    });
  };

  const popMole = () => {
    if (pausedRef.current || gameEndedRef.current) return;
    const currentDifficulty = difficultyRef.current;
    const duration = difficultySettings[currentDifficulty].duration;
    const index = Math.floor(Math.random() * TOTAL_HOLES);
    const isBomb = Math.random() < 0.2;

    setMoles((prev) => {
      const updated = [...prev];
      if (updated[index] === "empty") {
        updated[index] = isBomb ? "bomb" : "mole";
      }
      return updated;
    });

    setTimeout(() => {
      if (gameEndedRef.current) return;
      setMoles((prev) => {
        const updated = [...prev];
        if (updated[index] === "mole" && !pausedRef.current) {
          missesRef.current = missesRef.current + 1;
          setMisses(missesRef.current);
          comboRef.current = 0;
          setCombo(0);
          playSound("miss");
          updated[index] = "empty";
        } else if (updated[index] === "bomb") {
          bombsAvoidedRef.current = bombsAvoidedRef.current + 1;
          setBombsAvoided(bombsAvoidedRef.current);
          updated[index] = "empty";
        }
        return updated;
      });
    }, duration);
  };

  const startCountdown = (gameDifficulty, gTime, isDaily) => {
    setScreen("countdown");
    setCountdown(3);
    playSound("countdown");
    let count = 3;
    const timer = setInterval(() => {
      count--;
      if (count > 0) {
        setCountdown(count);
        playSound("countdown");
      } else {
        clearInterval(timer);
        setCountdown("GO!");
        playSound("go");
        setTimeout(() => {
          setCountdown(null);
          beginGame(gameDifficulty, gTime, isDaily);
        }, 600);
      }
    }, 1000);
  };

  const beginGame = (gameDifficulty, gTime, isDaily) => {
    setScore(0);
    scoreRef.current = 0;
    savedRef.current = false;
    comboRef.current = 0;
    maxComboRef.current = 0;
    difficultyRef.current = gameDifficulty;
    pausedRef.current = false;
    livesRef.current = 3;
    bombsAvoidedRef.current = 0;
    hitsRef.current = 0;
    missesRef.current = 0;
    gameEndedRef.current = false;
    setTimeLeft(gTime);
    setLives(3);
    setGameOver(false);
    setMoles(Array(TOTAL_HOLES).fill("empty"));
    setCombo(0);
    setMaxCombo(0);
    setMessage("");
    setPaused(false);
    setBombsAvoided(0);
    setHits(0);
    setMisses(0);
    setDailyMode(isDaily || false);
    setScreen("playing");
    setRunning(true);
    if (musicOn) startBgMusic();
  };

  const startGame = () => startCountdown(difficulty, gameTime, false);

  const togglePause = () => {
  const newPaused = !paused;

  setPaused(newPaused);
  pausedRef.current = newPaused;

  if (newPaused) {
    clearInterval(moleTimer.current);
    stopBgMusic();
  } else {
    moleTimer.current = setInterval(
      popMole,
      difficultySettings[difficultyRef.current].interval
    );

    if (musicOn) startBgMusic();
  }
};

  const handleWhack = (index, type) => {
    if (!running || paused || gameEndedRef.current) return;
    if (type === "empty") return;

    if (type === "bomb") {
      setMoles((prev) => {
        const updated = [...prev];
        updated[index] = "empty";
        return updated;
      });
      livesRef.current = livesRef.current - 1;
      setLives(livesRef.current);
      comboRef.current = 0;
      setCombo(0);
      setMessage("Bomb! -1 Life!");
      playSound("bomb");
      if (livesRef.current <= 0) {
        setTimeout(() => endGame(), 50);
      }
      return;
    }

    if (type === "mole") {
      // Set to empty IMMEDIATELY so timeout won't count as miss
      setMoles((prev) => {
        const updated = [...prev];
        updated[index] = "empty";
        return updated;
      });

      hitsRef.current = hitsRef.current + 1;
      setHits(hitsRef.current);
      comboRef.current = comboRef.current + 1;
      setCombo(comboRef.current);

      if (comboRef.current > maxComboRef.current) {
        maxComboRef.current = comboRef.current;
        setMaxCombo(comboRef.current);
      }

      let points = 1;

     if (difficultyRef.current === "Medium") points = 2;
     if (difficultyRef.current === "Hard") points = 3;

      if (comboRef.current >= 5) {
        points += 1;
      }
      
      scoreRef.current += points;
      setScore(scoreRef.current);
      playSound("whack");

      const currentAccuracy = hitsRef.current + missesRef.current > 0
        ? Math.round((hitsRef.current / (hitsRef.current + missesRef.current)) * 100) : 0;

      checkAchievements({
        score: scoreRef.current,
        maxCombo: maxComboRef.current,
        lives: livesRef.current,
        bombsAvoided: bombsAvoidedRef.current,
        accuracy: currentAccuracy,
      });
    }
  };

  useEffect(() => {
    if (running) {
      moleTimer.current = setInterval(popMole, difficultySettings[difficulty].interval);
    }
    return () => clearInterval(moleTimer.current);
  }, [running]);

  useEffect(() => {
    if (running) {
      countdownTimer.current = setInterval(() => {
        if (pausedRef.current || gameEndedRef.current) return;
        setTimeLeft((prev) => {
          if (prev <= 1) {
            endGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(countdownTimer.current);
  }, [running]);

  useEffect(() => { return () => stopBgMusic(); }, []);
  useEffect(() => { fetchTopScores(); }, []);

  const finalAccuracy = hits + misses > 0
    ? Math.round((hits / (hits + misses)) * 100) : 0;

  const THEMES = {
  Dark: {
    bg: "#1a1a2e",
    name: "Dark"
  },
  Forest: {
    bg: "#1a2e1a",
    name: "Forest"
  },
  Ocean: {
    bg: "#0a1628",
    name: "Ocean"
  },
  Sunset: {
    bg: "#2e1a1a",
    name: "Sunset"
  }
};
  // COUNTDOWN SCREEN
  if (screen === "countdown") {
    return (
      <div className="app">
        <h1>Whack-a-Mole</h1>
        <div className="countdown-box">
          <div className="countdown-number">{countdown}</div>
          <p className="countdown-text">
            {countdown === "GO!" ? "WHACK THOSE MOLES!" : "Get Ready..."}
          </p>
        </div>
      </div>
    );
  }

  // LOGIN SCREEN
  if (screen === "login") {
    return (
      <div className="app">
        <h1>Whack-a-Mole</h1>
        <div className="auth-box">
          <h2>Login</h2>
          {authSuccess && <p className="success-msg">{authSuccess}</p>}
          {authError && <p className="error-msg">{authError}</p>}
          <input className="name-input" type="text" placeholder="Username"
            value={username} onChange={(e) => { setUsername(e.target.value); setAuthError(""); }} />
          <input className="name-input" type="password" placeholder="Password"
            value={password} onChange={(e) => { setPassword(e.target.value); setAuthError(""); }} />
          <button className="btn" onClick={handleLogin}>Login</button>
          <p className="switch-text">
            {"Don't have an account? "}
            <span className="link" onClick={() => { setScreen("register"); setAuthError(""); setAuthSuccess(""); }}>
              Register here
            </span>
          </p>
        </div>
      </div>
    );
  }

  // REGISTER SCREEN
  if (screen === "register") {
    return (
      <div className="app">
        <h1>Whack-a-Mole</h1>
        <div className="auth-box">
          <h2>Register</h2>
          {authError && <p className="error-msg">{authError}</p>}
          <input className="name-input" type="text" placeholder="Username"
            value={username} onChange={(e) => { setUsername(e.target.value); setAuthError(""); }} />
          <input className="name-input" type="password" placeholder="Password"
            value={password} onChange={(e) => { setPassword(e.target.value); setAuthError(""); }} />
          <button className="btn" onClick={handleRegister}>Register</button>
          <p className="switch-text">
            {"Already have an account? "}
            <span className="link" onClick={() => { setScreen("login"); setAuthError(""); }}>
              Login here
            </span>
          </p>
        </div>
      </div>
    );
  }

  // HOME SCREEN
  if (screen === "home") {
    return (
      <div className="app">
        <h1>Whack-a-Mole</h1>

        <div className="welcome-bar">
          <span>Welcome, <b>{playerName}</b>!</span>
          <button className="logout-btn" onClick={() => {
            stopBgMusic();
            setScreen("login");
            setUsername(""); setPassword(""); setPlayerName("");
          }}>Logout</button>
        </div>

        <div className="settings-card">
          <div className="settings-row">
            <span className="settings-label">Theme</span>
            <div className="settings-options">
              {Object.keys(THEMES).map((t) => (
                <button key={t}
                  className={"chip " + (theme === t ? "chip-active" : "")}
                  onClick={() => setTheme(t)}>
                  {THEMES[t].name}
                </button>
              ))}
            </div>
          </div>

          <div className="divider" />

          <div className="settings-row">
            <span className="settings-label">Level</span>
            <div className="settings-options">
              {["Easy", "Medium", "Hard"].map((d) => (
                <button key={d}
                  className={"chip " + (difficulty === d ? "chip-active chip-" + d.toLowerCase() : "")}
                  onClick={() => setDifficulty(d)}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="divider" />

          <div className="settings-row">
            <span className="settings-label">Music</span>
            <div className="settings-options">
              <button
                className={"chip " + (musicOn ? "chip-active" : "")}
                onClick={() => setMusicOn(!musicOn)}>
                {musicOn ? "On" : "Off"}
              </button>
            </div>
          </div>
        </div>

        <p className="diff-desc">
          {difficulty === "Easy" && "Slow moles — perfect for beginners"}
          {difficulty === "Medium" && "Medium speed — balanced challenge"}
          {difficulty === "Hard" && "Fast moles — experts only!"}
        </p>

        <button className="btn btn-start" onClick={startGame}>Start Game</button>

        <button className="btn btn-secondary"
          onClick={() => setShowAchievements(!showAchievements)}>
          {"Achievements (" + unlockedAchievements.length + "/" + ACHIEVEMENTS.length + ")"}
        </button>

        {showAchievements && (
          <div className="achievements-box">
            <h3>Achievements</h3>
            {ACHIEVEMENTS.map((a) => (
              <div key={a.id}
                className={"achievement-row " + (unlockedAchievements.includes(a.id) ? "unlocked" : "locked")}>
                <span>{a.label}</span>
                <span className="ach-desc">{a.desc}</span>
                <span>{unlockedAchievements.includes(a.id) ? "Done" : "Locked"}</span>
              </div>
            ))}
          </div>
        )}

        {topScores.length > 0 && (
          <div className="leaderboard">
            <h3>Top Scores</h3>
            {topScores.map((s, i) => (
              <div key={s.id}
                className={"score-row " + (s.playerName === playerName ? "highlight-row" : "")}>
                <span>{i === 0 ? "1st" : i === 1 ? "2nd" : i === 2 ? "3rd" : (i + 1) + "th"}</span>
                <span>{s.playerName}</span>
                <span><b>{s.score}</b></span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // PLAYING SCREEN
  if (screen === "playing") {
    return (
      <div className="app">
        {newAchievement && (
          <div className="achievement-popup">
            Achievement Unlocked: {newAchievement.label}
          </div>
        )}
        <h1>Whack-a-Mole</h1>
        <p className="playing-name">Player: {playerName}</p>

        <div className="lives-row">
          {[...Array(3)].map((_, i) => (
            <span key={i} className="life-icon">{i < lives ? "❤️" : "🖤"}</span>
          ))}
        </div>

        <ScoreBoard score={score} bestScore={bestScore} />
        <Timer timeLeft={timeLeft} />

        <div className="accuracy-bar">
          <span>Hits: <b>{hits}</b></span>
          <span>Misses: <b>{misses}</b></span>
          <span>Accuracy: <b>{accuracy}%</b></span>
        </div>

        {message && <div className="combo-msg">{message}</div>}

        <div className="playing-top">
          <div className={"badge badge-" + difficulty.toLowerCase()}>{difficulty} Mode</div>
          <button className="pause-btn" onClick={togglePause}>
            {paused ? "Resume" : "Pause"}
          </button>
        </div>

        {paused && <div className="paused-overlay">PAUSED - Click Resume to continue</div>}

        <div className="grid">
          {moles.map((type, i) => (
            <Hole key={i} type={type} onWhack={() => handleWhack(i, type)} />
          ))}
        </div>
      </div>
    );
  }

  // GAME OVER SCREEN
  if (screen === "gameover") {
    return (
      <div className="app">
        <h1>Whack-a-Mole</h1>
        <div className="gameover">
          <h2>Game Over!</h2>
          <p>Player: <b>{playerName}</b></p>

          <div className="stats-grid">
            <div className="stat-box">
              <div className="stat-value">{score}</div>
              <div className="stat-label">Score</div>
            </div>
            <div className="stat-box">
              <div className="stat-value">{maxCombo}x</div>
              <div className="stat-label">Best Combo</div>
            </div>
            <div className="stat-box">
              <div className="stat-value">{finalAccuracy}%</div>
              <div className="stat-label">Accuracy</div>
            </div>
            <div className="stat-box">
              <div className="stat-value">{hits}</div>
              <div className="stat-label">Hits</div>
            </div>
            <div className="stat-box">
              <div className="stat-value">{misses}</div>
              <div className="stat-label">Misses</div>
            </div>
            <div className="stat-box">
              <div className="stat-value">{bombsAvoided}</div>
              <div className="stat-label">Bombs Avoided</div>
            </div>
          </div>

          <div className="lives-row" style={{ justifyContent: "center" }}>
            {[...Array(3)].map((_, i) => (
              <span key={i} className="life-icon">{i < lives ? "❤️" : "🖤"}</span>
            ))}
          </div>

          {score >= bestScore && score > 0 && <p className="new-best">New Best Score!</p>}

          <p className="label">Select Difficulty</p>
          <div className="difficulty-btns">
            {["Easy", "Medium", "Hard"].map((d) => (
              <button key={d}
                className={"diff-btn " + (difficulty === d ? "active" : "")}
                onClick={() => setDifficulty(d)}>{d}</button>
            ))}
          </div>

          <button className="btn" onClick={startGame}>Play Again</button>
          <button className="btn btn-secondary" onClick={() => setScreen("home")}>Home</button>
        </div>

        {topScores.length > 0 && (
          <div className="leaderboard">
            <h3>Top Scores</h3>
            {topScores.map((s, i) => (
              <div key={s.id}
                className={"score-row " + (s.playerName === playerName ? "highlight-row" : "")}>
                <span>{i === 0 ? "1st" : i === 1 ? "2nd" : i === 2 ? "3rd" : (i + 1) + "th"}</span>
                <span>{s.playerName}</span>
                <span><b>{s.score}</b></span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
}

export default App;