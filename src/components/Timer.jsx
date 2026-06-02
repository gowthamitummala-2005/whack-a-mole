function Timer({ timeLeft }) {
  return (
    <div className="timer">
      ⏱️ Time: <b>{timeLeft}s</b>
    </div>
  );
}

export default Timer;