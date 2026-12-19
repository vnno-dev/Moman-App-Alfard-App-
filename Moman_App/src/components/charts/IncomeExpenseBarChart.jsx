import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatRupiah } from '../../lib/format';
import { Card } from '../ui/Card';

export function IncomeExpenseBarChart({ income = 0, expense = 0 }) {
  const chartData = [
    { name: 'Pemasukan', amount: income, color: '#166534' },
    { name: 'Pengeluaran', amount: expense, color: '#B91C1C' },
  ];

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-[#17202A]">
          Pemasukan vs Pengeluaran
        </h3>
        <p className="text-xs text-[#64748B]">
          Perbandingan total uang masuk dan uang keluar bulan ini
        </p>
      </div>

      {income === 0 && expense === 0 ? (
        <div className="flex h-52 items-center justify-center rounded-md border border-dashed border-[#D5DCE4] text-xs text-[#64748B]">
          Belum ada transaksi pada bulan ini.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E6EBF0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: '#475569', fontWeight: 500 }}
                tickLine={false}
                axisLine={{ stroke: '#D5DCE4' }}
              />
              <YAxis
                tickFormatter={(val) =>
                  val >= 1000000
                    ? `${(val / 1000000).toFixed(1)}jt`
                    : val >= 1000
                      ? `${Math.round(val / 1000)}rb`
                      : val
                }
                tick={{ fontSize: 11, fill: '#64748B' }}
                tickLine={false}
                axisLine={false}
                width={52}
              />
              <Tooltip
                formatter={(value) => [formatRupiah(value), 'Total']}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '4px',
                  border: '1px solid #D5DCE4',
                  fontSize: '12px',
                  padding: '6px 10px',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                }}
              />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={64}>
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
