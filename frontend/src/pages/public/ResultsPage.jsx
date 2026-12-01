import { useState } from 'react'
import { Search, Trophy, Loader2 } from 'lucide-react'

const mockResults = [
  { rank: 1, bib: 'A001', name: 'Ahmad Fauzi', category: 'Marathon 42K', finishTime: '02:45:30', age: 28, gender: 'M' },
  { rank: 2, bib: 'A002', name: 'Budi Santoso', category: 'Marathon 42K', finishTime: '02:52:15', age: 32, gender: 'M' },
  { rank: 3, bib: 'A003', name: 'Citra Dewi', category: 'Marathon 42K', finishTime: '03:10:45', age: 25, gender: 'F' },
  { rank: 4, bib: 'B001', name: 'Dani Prasetyo', category: 'Half Marathon 21K', finishTime: '01:35:20', age: 29, gender: 'M' },
  { rank: 5, bib: 'B002', name: 'Eka Putri', category: 'Half Marathon 21K', finishTime: '01:42:10', age: 27, gender: 'F' }
]

export default function ResultsPage() {
  const [search, setSearch] = useState('')

  const filtered = mockResults.filter(
    (r) =>
      !search ||
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.bib.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Race Results</h1>
        <p className="text-gray-500">Official results published within 24 hours after race day</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or BIB number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Rank</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">BIB</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Name</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Category</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Finish Time</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Gender</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((result) => (
                <tr key={result.bib} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    {result.rank <= 3 ? (
                      <span className="flex items-center space-x-1">
                        <Trophy
                          className={`h-4 w-4 ${
                            result.rank === 1
                              ? 'text-yellow-500'
                              : result.rank === 2
                              ? 'text-gray-400'
                              : 'text-amber-600'
                          }`}
                        />
                        <span className="font-bold">{result.rank}</span>
                      </span>
                    ) : (
                      <span className="text-gray-600">{result.rank}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-primary-600">{result.bib}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{result.name}</td>
                  <td className="px-4 py-3 text-gray-600">{result.category}</td>
                  <td className="px-4 py-3 font-mono text-gray-900">{result.finishTime}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        result.gender === 'M'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-pink-100 text-pink-700'
                      }`}
                    >
                      {result.gender === 'M' ? 'Male' : 'Female'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Trophy className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No results found</p>
          </div>
        )}
      </div>
    </div>
  )
}
