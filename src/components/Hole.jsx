function Hole({ type, onWhack }) {
  return (
    <div
      className="hole"
      onClick={type !== "empty" ? onWhack : null}
    >
      {type === "mole" && (
        <span style={{
          fontSize: "5rem",
          lineHeight: "1",
          userSelect: "none",
          display: "block"
        }}>
          🐹
        </span>
      )}
      {type === "bomb" && (
        <span style={{
          fontSize: "4rem",
          lineHeight: "1",
          userSelect: "none",
          display: "block"
        }}>
          💣
        </span>
      )}
    </div>
  );
}

export default Hole;