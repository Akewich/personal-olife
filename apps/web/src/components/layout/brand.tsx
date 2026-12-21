export function Brand() {
  return <div className="brand" aria-label="personal-olife">
    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="17" fill="var(--brand)"/>
      <ellipse cx="18" cy="18" rx="7" ry="12" transform="rotate(38 18 18)" fill="none" stroke="white" strokeWidth="4"/>
      <circle cx="28" cy="9" r="5" fill="var(--lime)"/>
    </svg>
    olife
  </div>;
}
