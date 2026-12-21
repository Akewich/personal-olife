export function Illustration({ type }: { type: 'task' | 'goal' | 'money' }) {
  return <svg aria-hidden="true" width="110" height="84" viewBox="0 0 110 84" fill="none" stroke="#273679" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="55" cy="73" rx="43" ry="5" fill="#edf0fc" stroke="none"/>
    {type === 'goal' ? <>
      <path d="M55 32V6l25 7-25 9" fill="#ff896b"/>
      <path d="M9 71l28-32 13 13 20-13 31 32Z" fill="#8e9bff"/>
      <path d="M24 71l31-43 34 43Z" fill="#ccf478"/>
      <path d="M41 48l14-20 15 19-10-3-5 6-6-6Z" fill="white"/>
    </> : type === 'task' ? <g transform="rotate(-9 55 42)">
      <rect x="29" y="13" width="52" height="58" rx="7" fill="#94a5ff"/>
      <rect x="24" y="9" width="52" height="58" rx="7" fill="#ffffff"/>
      <path d="M35 5v10m14-10v10M63 5v10M34 28l4 4 6-8m5 5h15M34 44h28M34 54h20"/>
      <circle cx="77" cy="58" r="14" fill="#ccf478"/><path d="M70 58l5 5 9-10"/>
    </g> : <>
      <rect x="20" y="24" width="68" height="46" rx="9" fill="#a5b5ff"/>
      <circle cx="63" cy="25" r="17" fill="#ccf478"/>
      <path d="M21 38h67v23q0 9-9 9H29q-9 0-9-9Z" fill="#899aff"/>
      <rect x="69" y="45" width="24" height="16" rx="5" fill="#ffffff"/><path d="M77 53h1"/>
    </>}
  </svg>;
}
