function ProgressCircle({ value = 0, label, emoji = '📊' }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <section className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 p-6 text-center">
      <div className="relative flex h-28 w-28 items-center justify-center rounded-full" style={{ background: `conic-gradient(#14b8a6 ${safeValue * 3.6}deg, rgba(255,255,255,.10) 0deg)` }}>
        <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-[#111827]">
          <span className="text-xl font-bold text-white">{safeValue}%</span>
        </div>
      </div>
      <p className="mt-3 text-sm font-medium text-gray-200">{emoji} {label}</p>
    </section>
  );
}
export default ProgressCircle;
