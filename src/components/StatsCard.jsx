function StatsCard({ title, value }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-sm">
      <p className="mb-2 text-sm text-gray-400">{title}</p>
      <p className="m-0 text-2xl font-bold text-white">{value}</p>
    </section>
  );
}
export default StatsCard;
