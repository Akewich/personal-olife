import { Card } from '@/components/ui/card';
import type { ReactNode } from 'react';

const paths = {
  work: 'M4 6l2 2 4-5M4 16l2 2 4-5M13 6h7m-7 10h7',
  finance: 'M20 8H6a2 2 0 0 1 0-4h12v4M4 6v12a2 2 0 0 0 2 2h14V8m0 5h-5v3h5',
  subscriptions: 'M3 10a9 9 0 0 1 16-4l2 3m0-5v5h-5M21 14a9 9 0 0 1-16 4l-2-3m0 5v-5h5',
  goal: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4m-4 0 9-9m-4 1v3h3',
  done: 'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0m5 0 3 3 5-6',
  income: 'M6 6v12h12M6 18 18 6',
  expense: 'M6 6h12v12M6 18 18 6',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',
  refresh: 'M20 10a8 8 0 1 0 0 5M20 4v6h-6',
  logout: 'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
  plus: 'M5 12h14M12 5v14',
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function Orbit() {
  return (
    <svg className="orbit" aria-hidden="true" viewBox="0 0 240 200" fill="none">
      <g transform="rotate(-38 120 100)">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <ellipse
            key={i}
            cx="120"
            cy={65 + i * 8}
            rx="102"
            ry="43"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        ))}
        <circle cx="192" cy="97" r="14" fill="var(--lime)" />
        <circle cx="46" cy="166" r="7" fill="white" />
      </g>
    </svg>
  );
}

export function Overview({
  items,
}: {
  items: { label: string; value: ReactNode; icon: keyof typeof paths }[];
}) {
  return (
    <dl className="overview">
      {items.map(({ label, value, icon }, index) => (
        <Card key={label}>
          {index === 0 && <Orbit />}
          <dt className={icon}>
            <Icon name={icon} />
            {label}
          </dt>
          <dd>{value}</dd>
        </Card>
      ))}
    </dl>
  );
}
