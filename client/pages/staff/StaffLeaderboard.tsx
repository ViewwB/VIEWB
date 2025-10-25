import React, { useState, useMemo } from 'react';
import { Trophy, TrendingUp, Target, UserCheck, Award, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import BackButton from '@/components/BackButton';
import { staffService, LeaderboardEntry } from '@/lib/staff-service';
import { authService } from '@/lib/auth-service';

interface Medal {
  icon: React.ReactNode;
  color: string;
  gradient: string;
}

export default function StaffLeaderboard() {
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [filterBy, setFilterBy] = useState<'all' | 'team' | 'department'>('all');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [timeframe, setTimeframe] = useState('month');

  React.useEffect(() => {
    loadLeaderboard();
  }, [timeframe, filterBy, selectedDepartment]);

  const loadLeaderboard = () => {
    const data = staffService.getLeaderboard(timeframe, filterBy, selectedDepartment === 'all' ? undefined : selectedDepartment);
    setLeaderboardData(data);
  };

  const medals: { [key: number]: Medal } = {
    0: {
      icon: '🥇',
      color: 'gold',
      gradient: 'from-yellow-400 to-yellow-600'
    },
    1: {
      icon: '🥈',
      color: 'silver',
      gradient: 'from-gray-300 to-gray-500'
    },
    2: {
      icon: '🥉',
      color: 'bronze',
      gradient: 'from-orange-400 to-orange-600'
    }
  };

  const departments = useMemo(() => {
    const unique = Array.from(new Set(leaderboardData.map(entry => entry.department)));
    return unique;
  }, [leaderboardData]);

  const getMedialStyle = (rank: number) => {
    if (rank < 3) {
      const medal = medals[rank];
      return `bg-gradient-to-br ${medal.gradient}`;
    }
    return 'bg-gray-100';
  };

  const getAvatarBg = (rank: number) => {
    const colors = [
      'bg-gradient-to-br from-yellow-100 to-yellow-200',
      'bg-gradient-to-br from-gray-100 to-gray-200',
      'bg-gradient-to-br from-orange-100 to-orange-200',
      'bg-gradient-to-br from-blue-100 to-blue-200',
      'bg-gradient-to-br from-green-100 to-green-200',
      'bg-gradient-to-br from-purple-100 to-purple-200',
      'bg-gradient-to-br from-pink-100 to-pink-200',
      'bg-gradient-to-br from-indigo-100 to-indigo-200'
    ];
    return colors[rank % colors.length];
  };

  const topThree = leaderboardData.slice(0, 3);
  const restOfLeaderboard = leaderboardData.slice(3);

  const teamAverage = leaderboardData.length > 0 
    ? (leaderboardData.reduce((sum, entry) => sum + entry.points, 0) / leaderboardData.length).toFixed(0)
    : '0';

  const totalTasksCompleted = leaderboardData.reduce((sum, entry) => sum + entry.tasksCompleted, 0);
  const totalSalesValue = leaderboardData.reduce((sum, entry) => sum + entry.salesClosed, 0);
  const avgAttendance = leaderboardData.length > 0 
    ? (leaderboardData.reduce((sum, entry) => sum + (entry.attendanceRate || 0), 0) / leaderboardData.length).toFixed(1)
    : '0';

  if (!authService.hasPermission('viewPerformanceMetrics')) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <Trophy className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600">You don't have permission to view leaderboard data.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
        
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 leading-tight mb-2">
                Leaderboard
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Performance this {timeframe === 'week' ? 'week' : timeframe === 'month' ? 'month' : 'year'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 flex-shrink-0">
              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger className="h-11 rounded-lg border-gray-300 w-full sm:w-auto font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="year">This Year</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger className="h-11 rounded-lg border-gray-300 w-full sm:w-auto font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map(dept => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Team Average Progress */}
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-blue-700 mb-2">Team Average Score</p>
                  <p className="text-2xl sm:text-3xl font-bold text-blue-900">{teamAverage}</p>
                  <p className="text-xs sm:text-sm text-blue-700 mt-1">Based on {leaderboardData.length} team members</p>
                </div>
                <Progress value={parseInt(teamAverage)} max={100} className="h-3 rounded-full flex-1 sm:flex-none sm:w-32" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top 3 Medals */}
        {topThree.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
            {topThree.map((entry, index) => {
              const medal = medals[index];
              return (
                <Card 
                  key={entry.staffId}
                  className={`rounded-2xl shadow-lg hover:shadow-xl transition-all border-0 overflow-hidden relative`}
                >
                  {/* Background gradient */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${medal.gradient} opacity-10`}></div>
                  
                  <CardContent className="p-4 sm:p-6 relative z-10">
                    <div className="flex flex-col items-center text-center">
                      {/* Medal */}
                      <div className="text-6xl sm:text-7xl mb-3">{medal.icon}</div>

                      {/* Avatar */}
                      <div className={`w-16 h-16 sm:w-20 sm:h-20 ${getAvatarBg(index)} rounded-2xl flex items-center justify-center mb-3 border-2 ${
                        index === 0 ? 'border-yellow-300' : index === 1 ? 'border-gray-400' : 'border-orange-300'
                      }`}>
                        <span className={`text-2xl sm:text-3xl font-bold ${
                          index === 0 ? 'text-yellow-700' : index === 1 ? 'text-gray-700' : 'text-orange-700'
                        }`}>
                          {entry.staffName.charAt(0).toUpperCase()}
                        </span>
                      </div>

                      {/* Details */}
                      <div className="mb-4">
                        <div className="font-bold text-gray-900 text-lg line-clamp-1">{entry.staffName}</div>
                        <p className="text-xs sm:text-sm text-gray-600 line-clamp-1">{entry.role}</p>
                      </div>

                      {/* Points */}
                      <div className="text-center mb-4">
                        <div className={`text-2xl sm:text-3xl font-black ${
                          index === 0 ? 'text-yellow-600' : index === 1 ? 'text-gray-700' : 'text-orange-600'
                        }`}>
                          {entry.points}
                        </div>
                        <p className="text-xs text-gray-600 mt-1">Points</p>
                      </div>

                      {/* Rank Badge */}
                      <Badge className={`${
                        index === 0 ? 'bg-yellow-100 text-yellow-800' : index === 1 ? 'bg-gray-200 text-gray-800' : 'bg-orange-100 text-orange-800'
                      } rounded-lg font-bold text-sm py-2 px-3`}>
                        {index === 0 ? '🏆 1st Place' : index === 1 ? '🥈 2nd Place' : '🥉 3rd Place'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Full Leaderboard */}
        <Card className="rounded-2xl shadow-sm border-gray-200 bg-white mb-8">
          <CardHeader className="border-b border-gray-200">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Trophy className="h-5 w-5 text-yellow-600" />
              Complete Rankings
            </CardTitle>
            <CardDescription>All team members ranked by performance</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="hidden md:block">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-gray-900 text-sm">Rank</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-900 text-sm">Staff</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-900 text-sm">Role</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-900 text-sm">Points</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-900 text-sm">Tasks</th>
                    <th className="px-6 py-4 text-right font-semibold text-gray-900 text-sm">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {leaderboardData.map((entry, index) => (
                    <tr key={entry.staffId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900 text-lg">{index + 1}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 ${getAvatarBg(index)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                            <span className="font-bold text-gray-700">{entry.staffName.charAt(0).toUpperCase()}</span>
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 truncate">{entry.staffName}</div>
                            <div className="text-xs text-gray-600">{entry.department}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 line-clamp-1">{entry.role}</td>
                      <td className="px-6 py-4 text-center">
                        <div className="font-bold text-gray-900 text-lg">{entry.points}</div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Badge variant="outline" className="rounded-lg">{entry.tasksCompleted}</Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="text-sm font-semibold text-gray-900">{entry.attendanceRate || 0}%</div>
                          <div className={`w-1.5 h-1.5 rounded-full ${entry.attendanceRate! >= 90 ? 'bg-green-600' : entry.attendanceRate! >= 70 ? 'bg-yellow-600' : 'bg-red-600'}`}></div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile view */}
            <div className="md:hidden space-y-3 p-4">
              {leaderboardData.map((entry, index) => (
                <Card key={entry.staffId} className="rounded-2xl shadow-sm border-gray-200 hover:shadow-md transition-all bg-white">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="font-bold text-lg text-gray-900 w-6">{index + 1}</div>
                        <div className={`w-10 h-10 ${getAvatarBg(index)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                          <span className="font-bold text-gray-700">{entry.staffName.charAt(0).toUpperCase()}</span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900 truncate text-sm">{entry.staffName}</div>
                        <div className="text-xs text-gray-600 truncate">{entry.role}</div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="font-bold text-xl text-gray-900">{entry.points}</div>
                        <div className="text-xs text-gray-600">pts</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs text-center pt-3 border-t border-gray-100">
                      <div>
                        <div className="text-gray-600">Tasks</div>
                        <div className="font-semibold text-gray-900">{entry.tasksCompleted}</div>
                      </div>
                      <div>
                        <div className="text-gray-600">Attendance</div>
                        <div className="font-semibold text-gray-900">{entry.attendanceRate || 0}%</div>
                      </div>
                      <div>
                        <div className="text-gray-600">Department</div>
                        <div className="font-semibold text-gray-900 line-clamp-1">{entry.department}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {leaderboardData.length === 0 && (
              <div className="p-12 sm:p-16 text-center">
                <Trophy className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="font-medium text-gray-900 mb-1">No leaderboard data</p>
                <p className="text-sm text-gray-600">Performance data will appear once staff start completing tasks</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stats Section - 2×2 Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-blue-700 mb-2 line-clamp-1">Average Score</p>
                  <div className="text-2xl sm:text-3xl font-bold text-blue-900">{teamAverage}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
                  <Award className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-green-700 mb-2 line-clamp-1">Tasks Completed</p>
                  <div className="text-2xl sm:text-3xl font-bold text-green-900">{totalTasksCompleted}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
                  <Target className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-orange-700 mb-2 line-clamp-1">Sales Closed</p>
                  <div className="text-2xl sm:text-3xl font-bold text-orange-900">₹{(totalSalesValue / 100000).toFixed(1)}L</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-orange-200 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="h-5 w-5 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-purple-700 mb-2 line-clamp-1">Avg Attendance</p>
                  <div className="text-2xl sm:text-3xl font-bold text-purple-900">{avgAttendance}%</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-purple-200 flex items-center justify-center flex-shrink-0">
                  <UserCheck className="h-5 w-5 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
