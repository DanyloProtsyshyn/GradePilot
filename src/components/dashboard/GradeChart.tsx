import { useState } from 'react';
import { ChartNoAxesCombined, ChevronDown } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useGradePilot } from '../../context/GradeContext';
import { Card } from '../ui/Primitives';

const gpaSeries = [
  { key: 'unweightedGpa', name: 'Unweighted', color: '#5061f4' },
  { key: 'weightedGpa', name: 'Weighted', color: '#16b8a0' },
] as const;
const averageSeries = [{ key: 'averagePercent', name: 'Average grade', color: '#905bf7' }] as const;

export function GradeChart() {
  const { overall, data } = useGradePilot();
  const [monthly, setMonthly] = useState(false);
  const [average, setAverage] = useState(false);
  const history = monthly ? overall.monthlyGpaHistory : overall.weeklyGpaHistory;
  const series = average ? averageSeries : gpaSeries;
  const last = history[history.length - 1];
  const values = history.flatMap((point) => series.map(({ key }) => point[key]));
  // Pad to five equal intervals without duplicating rounded tick labels.
  const unit = average ? 1 : 0.1;
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;
  const step = Math.max(1, Math.ceil(((max - min) / unit + 2) / 5));
  const lower = Math.max(0, Math.floor((max + min) / (2 * unit) - 2.5 * step));
  const ticks = Array.from({ length: 6 }, (_, i) => Number(((lower + i * step) * unit).toFixed(1)));
  const format = (value: number) => average ? value.toFixed(1) + '%' : value.toFixed(2);
  const tick = { fontSize: 11.5, fill: data.settings.theme === 'dark' ? '#94a3b8' : '#6c7790' };
  const title = average ? 'Grade trend' : 'GPA progress';

  return (
    <Card className="flex flex-col p-4 sm:p-5 xl:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="panel-title chart-title relative inline-flex items-center gap-1.5">
          {title}<ChevronDown size={16} className="text-slate-500" />
          <select aria-label="Chart metric" className="absolute inset-0 w-full cursor-pointer rounded opacity-0"
            value={average ? 'average' : 'gpa'} onChange={(e) => setAverage(e.target.value === 'average')}>
            <option value="gpa">GPA progress</option>
            <option value="average">Grade trend</option>
          </select>
        </h2>
        <div className="chart-switch flex rounded-[10px] bg-[#f3f5f9] p-[3px] text-xs font-medium dark:bg-slate-800">
          {['Weekly', 'Monthly'].map((label, index) => (
            <button type="button" key={label} aria-pressed={monthly === !!index} onClick={() => setMonthly(!!index)}
              className={`rounded-lg px-2.5 py-[7px] sm:px-3 ${monthly === !!index ? 'bg-white text-brand-blue shadow-sm dark:bg-slate-700 dark:text-indigo-200' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {last ? <>
        <div className="mb-4 mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          {series.map(({ name, color, key }) => (
            <span className="inline-flex items-center gap-1.5" key={name}>
              <span className="h-2 w-2 rounded-full" style={{ background: color }}/>
              {name} <strong className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">{format(last[key])}</strong>
            </span>
          ))}
        </div>
        <div className="relative min-h-[194px] flex-1 sm:min-h-[216px]">
          <div className="absolute inset-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 9, right: 10, left: 0, bottom: 1 }} accessibilityLayer>
                <defs>
                  {series.map(({ key, color }) => (
                    <linearGradient key={key} id={key} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={key === 'weightedGpa' ? .12 : .21}/>
                      <stop offset="100%" stopColor={color} stopOpacity={0}/>
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={data.settings.theme === 'dark' ? '#334155' : '#e3e7ef'} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={tick} tickMargin={12} minTickGap={28} interval="preserveStartEnd" />
                <YAxis domain={[ticks[0], ticks[5]]} ticks={ticks} interval={0} axisLine={false} tickLine={false} tick={tick} width={average ? 46 : 38} tickMargin={9}
                  tickFormatter={(v: number) => average ? v + '%' : v.toFixed(1)} />
                <Tooltip formatter={(value: number) => format(value)}
                  contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12, boxShadow: '0 6px 16px #16234512' }}
                  cursor={{ stroke: '#94a3b8', strokeDasharray: '4 4' }} />
                {series.map(({ key, name, color }) => (
                  <Area key={key} type="monotone" name={name} dataKey={key} stroke={color} strokeWidth={2.7}
                    fill={`url(#${key})`} isAnimationActive={false} activeDot={{ r: 5 }} strokeLinecap="round"
                    dot={({ cx, cy, index }) => index === history.length - 1
                      ? <circle key={index} cx={cx} cy={cy} r={4.5} fill={color} stroke="white" strokeWidth={2}/>
                      : <g key={index} />} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </> : (
        <div className="grid min-h-52 flex-1 place-content-center justify-items-center gap-3 text-center text-sm text-slate-500 dark:text-slate-400">
          <ChartNoAxesCombined size={28} />Add a grade to see your progress.
        </div>
      )}
    </Card>
  );
}
