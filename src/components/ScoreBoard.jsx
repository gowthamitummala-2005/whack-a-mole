function ScoreBoard({ score, bestScore }) {
  return (
    <div className="scoreboard">
      <span>Score: <b>{score}</b></span>
      <span>Best: <b>{bestScore}</b></span>
    </div>
  );
}

export default ScoreBoard;
