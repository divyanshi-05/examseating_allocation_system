import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

const navy = '#214889'
const blue = '#4b7cc8'
const semesterColors = [navy, '#3964a5', '#688dc7', '#21736f', '#47948c', '#a36424', '#996091', '#6862a3']

function ChartPanel({ title, description, data, columns, children }) {
  return (
    <section className="dashboard-panel">
      <h2>{title}</h2>
      <p className="dashboard-description">{description}</p>
      {data?.length > 0 && (
        <>
          {children}
          <details className="chart-data">
            <summary>View chart data</summary>
            <div className="dashboard-table-scroll" tabIndex={0} role="region" aria-label={`${title} data`}>
              <table className="dashboard-table" aria-label={title}>
                <thead><tr>{columns.map(({ key, title }) => <th scope="col" key={key}>{title}</th>)}</tr></thead>
                <tbody>{data.map((row) => (
                  <tr key={row.label}>
                    {columns.map(({ key }) => key === 'label'
                      ? <th scope="row" key={key}>{row.label}</th>
                      : <td key={key}>{row[key] ?? 'Unavailable'}</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  )
}

function Bars({ data, roomComparison = false }) {
  return (
    <div className="chart-scroll" role="region" aria-label="Bar chart" tabIndex={0}>
      <div className="chart-size" style={{ minWidth: Math.max(230, data.length * 59 + 42) }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#dce3ee" vertical={false} />
            <XAxis dataKey="label" interval={0} tick={{ fill: '#52617b', fontSize: 12 }} />
            <YAxis allowDecimals={false} width={37} tick={{ fill: '#52617b', fontSize: 12 }} />
            <Tooltip cursor={{ fill: '#edf3fb' }} />
            {roomComparison && <Legend />}
            {roomComparison ? (
              <Bar key="capacity" dataKey="capacity" name="Room capacity" fill={navy} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            ) : (
              <Bar key="students" dataKey="students" name="Students" fill={navy} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            )}
            {roomComparison && <Bar dataKey="configured" name="Configured seats" fill={blue} radius={[4, 4, 0, 0]} isAnimationActive={false} />}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default function DashboardCharts({ departments, semesters, rooms }) {
  const semesterTotal = semesters?.reduce((sum, row) => sum + row.students, 0)
  return (
    <div className="dashboard-charts">
      <ChartPanel title="Students by department" data={departments}
        description={departments === undefined ? 'Department distribution is unavailable.' : departments.length ? 'Student counts by department code.' : 'No departments are available to chart.'}
        columns={[{ key: 'label', title: 'Department' }, { key: 'students', title: 'Students' }]}>
        <Bars data={departments} />
      </ChartPanel>
      <ChartPanel title="Students by semester" data={semesters}
        description={semesters === undefined ? 'Semester distribution is unavailable.' : semesterTotal ? 'Student counts for semesters 1 through 8.' : 'No students are recorded in semesters 1 through 8.'}
        columns={[{ key: 'label', title: 'Semester' }, { key: 'students', title: 'Students' }]}>
        {semesterTotal > 0 && (
          <div className="chart-size">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie data={semesters} nameKey="label" dataKey="students" innerRadius="48%" outerRadius="79%" isAnimationActive={false}>
                  {semesters.map(({ label }, index) => <Cell key={label} fill={semesterColors[index]} />)}
                </Pie>
                <Tooltip formatter={(value, name) => [value, `Semester ${name}`]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
        {semesters && <ul className="semester-legend" aria-label="Semester student counts">
          {semesters.map(({ label, students }, index) => (
            <li key={label}><span aria-hidden="true" style={{ background: semesterColors[index] }} />Sem {label}: {students}</li>
          ))}
        </ul>}
      </ChartPanel>
      <ChartPanel title="Room capacity and configured seats" data={rooms}
        description={rooms === undefined ? 'Room data is unavailable.' : !rooms.length ? 'No examination rooms have been configured.' : rooms.some(({ configured }) => configured === undefined) ? 'Configured seat counts are unavailable for some rooms.' : 'Compare each room’s capacity with its configured seat count.'}
        columns={[{ key: 'label', title: 'Room' }, { key: 'capacity', title: 'Capacity' }, { key: 'configured', title: 'Configured seats' }]}>
        <Bars data={rooms} roomComparison />
      </ChartPanel>
    </div>
  )
}
