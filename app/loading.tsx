export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading SolScope data">
      <section className="hero hero-grid">
        <div>
          <div className="skel" style={{ width: 180, height: 26, borderRadius: 999 }} />
          <div className="skel" style={{ width: "85%", height: 56, marginTop: 18 }} />
          <div className="skel" style={{ width: "65%", height: 56, marginTop: 10 }} />
          <div className="skel" style={{ width: "90%", height: 20, marginTop: 22 }} />
          <div className="skel" style={{ width: "75%", height: 20, marginTop: 8 }} />
        </div>
        <div className="skel" style={{ height: 240, borderRadius: 22 }} />
      </section>
      <div className="stats">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skel" style={{ height: 96, borderRadius: 16 }} />
        ))}
      </div>
      <section className="section">
        <div className="skel" style={{ width: 280, height: 28 }} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skel" style={{ height: 52, marginTop: 10, borderRadius: 12 }} />
        ))}
      </section>
    </div>
  );
}
