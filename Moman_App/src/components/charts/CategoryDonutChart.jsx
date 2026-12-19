import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CHART_SERIES_COLORS } from '../../lib/defaultCategories';
import { formatRupiah } from '../../lib/format';
import { Card } from '../ui/Card';

export function CategoryDonutChart({ data = [] }) {
  const coloredData = data.map((item, idx) => ({
    ...item,
    chartColor: CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length],
  }));

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-[#17202A]">Pengeluaran per Kategori</h3>
        <p className="text-xs text-[#64748B]">
          Urutan porsi pengeluaran terbesar ke terkecil
        </p>
      </div>

      {coloredData.length === 0 ? (
        <div className="flex h-52 items-center justify-center rounded-md border border-dashed border-[#D5DCE4] text-xs text-[#64748B]">
          Belum ada pengeluaran pada bulan ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
          <div className="h-52 w-full md:col-span-5">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={coloredData}
                  dataKey="total"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={46}
                  outerRadius={78}
                  paddingAngle={1}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {coloredData.map((entry) => (
                    <Cell key={entry.categoryId} fill={entry.chartColor} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatRupiah(value)}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '4px',
                    border: '1px solid #D5DCE4',
                    fontSize: '12px',
                    padding: '6px 10px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Tabel Legenda Terurut */}
          <div className="overflow-hidden rounded-md border border-[#E6EBF0] md:col-span-7">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E6EBF0] bg-[#EEF1F4] text-[#475569]">
                <tr>
                  <th className="px-3 py-2 font-medium">Kategori</th>
                  <th className="px-3 py-2 text-right font-medium">Nominal</th>
                  <th className="px-3 py-2 text-right font-medium">Porsi</th>
                </tr>
              </thead>
              <tbody>
                {coloredData.map((item) => (
                  <tr
                    key={item.categoryId}
                    className="border-b border-[#E6EBF0] last:border-b-0"
                  >
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: item.chartColor }}
                        />
                        <span className="font-medium text-[#17202A]">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right font-medium tabular-nums text-[#17202A]">
                      {formatRupiah(item.total)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-[#475569]">
                      {item.percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  );
}
