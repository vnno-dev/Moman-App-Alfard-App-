import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatRupiah } from '../../lib/format';
import { Card } from '../ui/Card';

export function DailyTrendChart({ data = [] }) {
  const hasSpending = data.some((d) => d.expense > 0);
  const peakDay = data.reduce(
    (max, d) => (d.expense > max.expense ? d : max),
    { day: '-', expense: 0 }
  );

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">Tren Pengeluaran Harian</h3>
          <p className="text-xs text-ink-muted">
            Pergerakan pengeluaran harian sepanjang bulan terpilih
          </p>
        </div>
        {hasSpending && (
          <p className="text-xs tabular-nums text-ink-secondary">
            Puncak tanggal {peakDay.day}:{' '}
            <span className="font-semibold text-ink">{formatRupiah(peakDay.expense)}</span>
          </p>
        )}
      </div>

      {!hasSpending ? (
        <div className="flex h-52 items-center justify-center rounded-md border border-dashed border-[#D5DCE4] text-xs text-[#64748B]">
          Belum ada pengeluaran harian pada bulan ini.
        </div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E6EBF0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={{ stroke: '#D5DCE4' }}
              />
              <YAxis
                tickFormatter={(val) => (val >= 1000 ? `${Math.round(val / 1000)}rb` : val)}
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <Tooltip
                labelFormatter={(day) => `Tanggal ${day}`}
                formatter={(value) => [formatRupiah(value), 'Pengeluaran']}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '4px',
                  border: '1px solid #D5DCE4',
                  fontSize: '12px',
                  padding: '6px 10px',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                }}
              />
              <Line
                type="monotone"
                dataKey="expense"
                stroke="#1E3A5F"
                strokeWidth={2}
                dot={{ r: 2, fill: '#1E3A5F' }}
                activeDot={{ r: 4, fill: '#1E3A5F' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
