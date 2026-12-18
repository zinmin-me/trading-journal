'use client';

import {useEffect, useId, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, Scatter, ScatterChart, Tooltip, XAxis, YAxis, type TooltipContentProps} from 'recharts';

type Point = {name: string; value: number};
const tooltip: CSSProperties = {background: 'var(--surface-raised)', border: '1px solid var(--line-strong)', borderRadius: 12, color: 'var(--text)', boxShadow: 'var(--shadow-lg)'};
const tick = {fill: 'var(--muted)', fontSize: 11};
const barGrid = {stroke: 'var(--chart-grid)', strokeDasharray: '3 5', vertical: false as const};

function BarTooltip({active, label, payload, currency}: Pick<TooltipContentProps, 'active' | 'label' | 'payload'> & {currency?: string}) {
  const entry = payload?.[0];
  if (!active || entry?.value == null) return null;
  const value = Number(entry.value);
  const valueTone = value < 0 ? 'negative' : value > 0 ? 'positive' : 'neutral';
  const formatted = `${value > 0 ? '+' : ''}${new Intl.NumberFormat('en-US', {style: 'currency', currency: currency ?? 'USD'}).format(value)}`;
  return <div className="chart-tooltip"><div className="chart-tooltip-label">{label}</div><div className={`chart-tooltip-value ${valueTone}`}><span className="chart-tooltip-dot" />{formatted}</div></div>;
}

function BarGradients({id}: {id: string}) {
  return <defs>
    <linearGradient id={`${id}-positive`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--green)" /><stop offset="100%" stopColor="var(--green-strong)" /></linearGradient>
    <linearGradient id={`${id}-negative`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--red)" stopOpacity=".78" /><stop offset="100%" stopColor="var(--red)" /></linearGradient>
  </defs>;
}

function Frame({small = false, label, children}: {small?: boolean; label: string; children: (width: number, height: number) => ReactNode}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(240);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const style = getComputedStyle(element);
      setWidth(Math.max(0, element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const height = small ? 214 : 242;
  return <div ref={ref} className={`chart-wrap ${small ? 'chart-small' : ''}`} role="img" aria-label={label}>{children(width, height)}</div>;
}

export function LineChart({data, color = 'var(--green)', currency = 'USD'}: {data: Point[]; color?: string; currency?: string}) {
  const rawId = useId();
  const gradientId = `chart-gradient-${rawId.replaceAll(':', '')}`;
  if (!data.length) return <div className="chart-empty">Chart appears after closed trades are recorded.</div>;
  return <Frame label="Performance over time">{(width, height) => <AreaChart width={width} height={height} data={data} margin={{top: 10, right: 10, left: 0, bottom: 0}}><defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={.3} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="name" tick={tick} tickLine={false} axisLine={false} minTickGap={28} /><YAxis tick={tick} tickLine={false} axisLine={false} width={55} /><Tooltip contentStyle={tooltip} itemStyle={{color: 'var(--text)'}} labelStyle={{color: 'var(--text-soft)'}} formatter={value => new Intl.NumberFormat('en-US', {style: 'currency', currency}).format(Number(value))} /><Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} fill={`url(#${gradientId})`} isAnimationActive={false} /></AreaChart>}</Frame>;
}

export function Bars({data, currency = 'USD'}: {data: Point[]; currency?: string}) {
  const rawId = useId();
  const gradientId = `bars-${rawId.replaceAll(':', '')}`;
  if (!data.length) return <div className="chart-empty">Chart appears after closed trades are recorded.</div>;
  return <Frame small label="Performance by category">{(width, height) => <BarChart width={width} height={height} data={data} barCategoryGap="28%" margin={{top: 12, right: 10, left: 0, bottom: 2}}>
    <BarGradients id={gradientId} />
    <CartesianGrid {...barGrid} />
    <ReferenceLine y={0} stroke="var(--line-strong)" strokeWidth={1.5} />
    <XAxis dataKey="name" tick={tick} tickLine={false} axisLine={false} tickMargin={10} minTickGap={14} />
    <YAxis tick={tick} tickLine={false} axisLine={false} width={55} />
    <Tooltip cursor={{fill: 'var(--hover)', fillOpacity: .55}} content={props => <BarTooltip active={props.active} label={props.label} payload={props.payload} currency={currency} />} />
    <Bar dataKey="value" maxBarSize={32} radius={[6, 6, 6, 6]} isAnimationActive={false}>
      {data.map((point, index) => <Cell key={index} fill={`url(#${gradientId}-${point.value < 0 ? 'negative' : 'positive'})`} />)}
    </Bar>
  </BarChart>}</Frame>;
}

type DistributionPoint = Point & {fill: string};

const outcomeColors = ['var(--green)', 'var(--red)', 'var(--blue)'];
const rMultipleColors = [
  'var(--red)',
  'color-mix(in srgb, var(--red) 78%, var(--surface))',
  'color-mix(in srgb, var(--red) 62%, var(--surface))',
  'color-mix(in srgb, var(--green) 62%, var(--surface))',
  'color-mix(in srgb, var(--green) 78%, var(--surface))',
  'var(--green)',
];

function share(value: number, total: number) {
  return new Intl.NumberFormat('en-US', {style: 'percent', maximumFractionDigits: 1}).format(total ? value / total : 0);
}

function DistributionTooltip({active, payload, total}: Pick<TooltipContentProps, 'active' | 'payload'> & {total: number}) {
  const point = payload?.[0]?.payload as DistributionPoint | undefined;
  if (!active || !point) return null;
  return <div className="chart-tooltip">
    <div className="chart-tooltip-label">{point.name}</div>
    <div className="chart-tooltip-value" style={{color: point.fill}}><span className="chart-tooltip-dot" />{point.value} {point.value === 1 ? 'trade' : 'trades'}</div>
    <div className="distribution-tooltip-share">{share(point.value, total)} of total</div>
  </div>;
}

export function DistributionPie({data, variant, label}: {data: Point[]; variant: 'outcome' | 'rMultiple'; label: string}) {
  const colors = variant === 'outcome' ? outcomeColors : rMultipleColors;
  const points: DistributionPoint[] = data.map((point, index) => ({...point, fill: colors[index % colors.length]}));
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const chartData = total ? points.filter(point => point.value > 0) : [{name: 'No trades', value: 1, fill: 'var(--line-strong)'}];

  return <div className="distribution-chart">
    <div className="distribution-layout">
      <div className="distribution-visual" role="img" aria-label={`${label}: ${points.map(point => `${point.name} ${point.value}`).join(', ')}`}>
        <PieChart width={208} height={208}>
          <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={61} outerRadius={91} paddingAngle={total ? 2 : 0} cornerRadius={5} stroke="var(--surface)" strokeWidth={2} isAnimationActive={false}>
            {chartData.map(point => <Cell key={point.name} fill={point.fill} />)}
          </Pie>
          {total > 0 && <Tooltip wrapperStyle={{zIndex: 5}} content={props => <DistributionTooltip active={props.active} payload={props.payload} total={total} />} />}
        </PieChart>
        <div className="distribution-center"><strong>{total}</strong><span>{total === 1 ? 'trade' : 'trades'}</span></div>
      </div>
      <ul className="distribution-legend">
        {points.map(point => <li key={point.name}>
          <span className="distribution-legend-swatch" style={{background: point.fill}} />
          <span className="distribution-legend-name">{point.name}</span>
          <span className="distribution-legend-meta"><strong>{point.value}</strong><small>{share(point.value, total)}</small></span>
        </li>)}
      </ul>
    </div>
  </div>;
}

export function RiskScatter({data, currency = 'USD'}: {data: {risk: number; r: number}[]; currency?: string}) {
  if (!data.length) return <div className="chart-empty">Add risk amounts to compare risk and realized R.</div>;
  return <Frame small label="Risk amount versus realized R multiple">{(width, height) => <ScatterChart width={width} height={height} margin={{top: 10, right: 18, bottom: 10, left: 0}}><CartesianGrid stroke="var(--chart-grid)" /><XAxis type="number" dataKey="risk" name="Risk" unit={currency === 'USD' ? '$' : ''} tick={tick} /><YAxis type="number" dataKey="r" name="R" unit="R" tick={tick} /><Tooltip cursor={{strokeDasharray: '3 3'}} contentStyle={tooltip} itemStyle={{color: 'var(--text)'}} labelStyle={{color: 'var(--text-soft)'}} /><Scatter data={data} fill="var(--blue)" isAnimationActive={false} /></ScatterChart>}</Frame>;
}
