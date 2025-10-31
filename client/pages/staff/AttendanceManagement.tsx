import React, { useState, useEffect } from 'react';
import { Clock, Calendar, CheckCircle, XCircle, MapPin, Plus, Filter, Download, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { staffService, AttendanceRecord, LeaveRequest } from '@/lib/staff-service';
import { authService } from '@/lib/auth-service';
import BackButton from '@/components/BackButton';

interface LeaveFormData {
  type: 'sick' | 'casual' | 'annual' | 'emergency' | 'maternity' | 'other';
  startDate: string;
  endDate: string;
  reason: string;
}

export default function AttendanceManagement() {
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState('');
  const [staffFilter, setstaffFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [leaveFormData, setLeaveFormData] = useState<LeaveFormData>({
    type: 'casual',
    startDate: '',
    endDate: '',
    reason: ''
  });

  const user = authService.getCurrentUser();
  const canManageAll = authService.hasPermission('hrAndStaffAttendance');

  useEffect(() => {
    loadAttendanceData();
    loadLeaveRequests();
    checkTodayAttendance();
  }, []);

  const loadAttendanceData = () => {
    const records = staffService.getAttendanceRecords(
      canManageAll ? staffFilter : user?.id,
      dateFilter ? dateFilter : undefined
    );
    setAttendanceRecords(records);
  };

  const loadLeaveRequests = () => {
    const requests = staffService.getLeaveRequests(canManageAll ? staffFilter : user?.id);
    setLeaveRequests(requests);
  };

  const checkTodayAttendance = () => {
    if (!user) return;
    
    const today = new Date().toISOString().split('T')[0];
    const todayRecord = attendanceRecords.find(record => 
      record.staffId === user.id && record.date === today
    );
    
    setTodayRecord(todayRecord || null);
    setIsCheckedIn(!!todayRecord?.checkIn && !todayRecord?.checkOut);
  };

  const handleCheckIn = async () => {
    setIsLoading(true);
    setError('');

    try {
      let location;
      if (navigator.geolocation) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject);
          });
          
          location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            address: 'Current Location'
          };
        } catch (geoError) {
        }
      }

      const result = await staffService.checkIn(location);
      
      if (result.success) {
        loadAttendanceData();
        checkTodayAttendance();
      } else {
        setError(result.message);
      }
    } catch (error) {
      setError('Failed to check in');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setIsLoading(true);
    setError('');

    try {
      const result = await staffService.checkOut();
      
      if (result.success) {
        loadAttendanceData();
        checkTodayAttendance();
      } else {
        setError(result.message);
      }
    } catch (error) {
      setError('Failed to check out');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (!leaveFormData.startDate || !leaveFormData.endDate || !leaveFormData.reason.trim()) {
        setError('All fields are required');
        return;
      }

      const startDate = new Date(leaveFormData.startDate);
      const endDate = new Date(leaveFormData.endDate);
      const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      if (days <= 0) {
        setError('End date must be after start date');
        return;
      }

      const leaveData = {
        ...leaveFormData,
        days
      };

      const result = await staffService.submitLeaveRequest(leaveData);
      
      if (result.success) {
        loadLeaveRequests();
        setIsLeaveDialogOpen(false);
        resetLeaveForm();
      } else {
        setError(result.message);
      }
    } catch (error) {
      setError('Failed to submit leave request');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveLeave = async (leaveId: string) => {
    if (!user) return;
    
    const result = await staffService.approveLeaveRequest(leaveId, user.id);
    if (result.success) {
      loadLeaveRequests();
    }
  };

  const handleRejectLeave = async (leaveId: string) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;
    
    const result = await staffService.rejectLeaveRequest(leaveId, reason);
    if (result.success) {
      loadLeaveRequests();
    }
  };

  const resetLeaveForm = () => {
    setLeaveFormData({
      type: 'casual',
      startDate: '',
      endDate: '',
      reason: ''
    });
    setError('');
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      present: 'bg-green-100 text-green-800',
      absent: 'bg-red-100 text-red-800',
      late: 'bg-yellow-100 text-yellow-800',
      early_leave: 'bg-orange-100 text-orange-800',
      holiday: 'bg-blue-100 text-blue-800',
      leave: 'bg-purple-100 text-purple-800'
    };
    return variants[status as keyof typeof variants] || 'bg-gray-100 text-gray-800';
  };

  const getLeaveStatusBadge = (status: string) => {
    const variants = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    };
    return variants[status as keyof typeof variants] || 'bg-gray-100 text-gray-800';
  };

  const formatTime = (timeString: string) => {
    return new Date(timeString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <Alert>
          <AlertDescription>Please log in to access attendance management.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const presentCount = attendanceRecords.filter(r => r.status === 'present').length;
  const absentCount = attendanceRecords.filter(r => r.status === 'absent').length;
  const lateCount = attendanceRecords.filter(r => r.status === 'late').length;
  const onLeaveCount = attendanceRecords.filter(r => r.status === 'leave').length;

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
        
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 leading-tight mb-2">
                Attendance
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Track attendance and manage leave requests
              </p>
            </div>

            <Dialog open={isLeaveDialogOpen} onOpenChange={setIsLeaveDialogOpen}>
              <DialogTrigger asChild>
                <Button className="h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-6 flex items-center gap-2 flex-shrink-0 font-medium">
                  <Plus className="w-5 h-5" />
                  <span className="hidden sm:inline">Mark Attendance</span>
                  <span className="sm:hidden">Mark</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="rounded-2xl">
                <DialogHeader>
                  <DialogTitle>Submit Leave Request</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmitLeave} className="space-y-4">
                  <div>
                    <Label htmlFor="leaveType">Leave Type</Label>
                    <Select 
                      value={leaveFormData.type} 
                      onValueChange={(value: any) => setLeaveFormData(prev => ({ ...prev, type: value }))}
                    >
                      <SelectTrigger className="h-11 rounded-lg">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sick">Sick Leave</SelectItem>
                        <SelectItem value="casual">Casual Leave</SelectItem>
                        <SelectItem value="annual">Annual Leave</SelectItem>
                        <SelectItem value="emergency">Emergency Leave</SelectItem>
                        <SelectItem value="maternity">Maternity Leave</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="startDate">Start Date</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={leaveFormData.startDate}
                        onChange={(e) => setLeaveFormData(prev => ({ ...prev, startDate: e.target.value }))}
                        required
                        className="h-11 rounded-lg"
                      />
                    </div>
                    <div>
                      <Label htmlFor="endDate">End Date</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={leaveFormData.endDate}
                        onChange={(e) => setLeaveFormData(prev => ({ ...prev, endDate: e.target.value }))}
                        required
                        className="h-11 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="reason">Reason</Label>
                    <Textarea
                      id="reason"
                      value={leaveFormData.reason}
                      onChange={(e) => setLeaveFormData(prev => ({ ...prev, reason: e.target.value }))}
                      placeholder="Please provide reason for leave..."
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setIsLeaveDialogOpen(false)} className="rounded-lg">
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700 rounded-lg">
                      {isLoading ? 'Submitting...' : 'Submit Request'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {/* Summary Strip - 2×2 Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-green-700 mb-2 line-clamp-1">Present</p>
                  <div className="text-2xl sm:text-3xl font-bold text-green-900">{presentCount}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-red-700 mb-2 line-clamp-1">Absent</p>
                  <div className="text-2xl sm:text-3xl font-bold text-red-900">{absentCount}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-red-200 flex items-center justify-center flex-shrink-0">
                  <XCircle className="h-5 w-5 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-yellow-700 mb-2 line-clamp-1">Late</p>
                  <div className="text-2xl sm:text-3xl font-bold text-yellow-900">{lateCount}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-yellow-200 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="h-5 w-5 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-blue-700 mb-2 line-clamp-1">On Leave</p>
                  <div className="text-2xl sm:text-3xl font-bold text-blue-900">{onLeaveCount}</div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
                  <Calendar className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="attendance" className="space-y-6">
          <TabsList className="grid grid-cols-2 w-full font-medium">
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="leave">Leave Management</TabsTrigger>
          </TabsList>

          {/* Attendance Tab */}
          <TabsContent value="attendance" className="space-y-6">
            {/* Today's Attendance Card */}
            <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
              <CardHeader className="border-b border-gray-200">
                <CardTitle className="flex items-center text-lg">
                  <Clock className="h-5 w-5 mr-2 text-blue-600" />
                  Today's Attendance
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-2 text-sm">
                    {todayRecord ? (
                      <div className="space-y-2">
                        <div className="flex items-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                          <span>Checked in at {formatTime(todayRecord.checkIn!)}</span>
                        </div>
                        {todayRecord.checkOut && (
                          <div className="flex items-center">
                            <XCircle className="h-4 w-4 text-red-500 mr-2" />
                            <span>Checked out at {formatTime(todayRecord.checkOut)}</span>
                          </div>
                        )}
                        {todayRecord.workingHours > 0 && (
                          <div className="text-gray-600">
                            Working hours: {todayRecord.workingHours.toFixed(1)} hours
                          </div>
                        )}
                        {todayRecord.location && (
                          <div className="flex items-center text-gray-600">
                            <MapPin className="h-4 w-4 mr-1" />
                            {todayRecord.location.address}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-gray-500">No attendance record for today</div>
                    )}
                  </div>
                  
                  <div className="flex gap-2 flex-shrink-0">
                    {!todayRecord?.checkIn ? (
                      <Button onClick={handleCheckIn} disabled={isLoading} className="h-11 bg-green-600 hover:bg-green-700 rounded-lg font-medium">
                        {isLoading ? 'Checking in...' : 'Check In'}
                      </Button>
                    ) : !todayRecord?.checkOut ? (
                      <Button onClick={handleCheckOut} disabled={isLoading} variant="outline" className="h-11 rounded-lg font-medium">
                        {isLoading ? 'Checking out...' : 'Check Out'}
                      </Button>
                    ) : (
                      <Badge className="bg-green-100 text-green-800 h-11 px-3 rounded-lg">
                        Completed for today
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Filters */}
            {canManageAll && (
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <Input
                    placeholder="Staff ID filter..."
                    value={staffFilter}
                    onChange={(e) => setStaffFilter(e.target.value)}
                    className="h-11 rounded-lg"
                  />
                </div>
                <div className="flex-1">
                  <Input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="h-11 rounded-lg"
                  />
                </div>
                <Button onClick={loadAttendanceData} className="h-11 rounded-lg font-medium">
                  <Filter className="h-4 w-4 mr-2" />
                  Apply
                </Button>
              </div>
            )}

            {/* Attendance Records */}
            <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
              <CardHeader className="border-b border-gray-200">
                <CardTitle>Attendance Log</CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-3">
                  {attendanceRecords.map((record) => (
                    <div key={record.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors bg-white">
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="font-semibold text-gray-900 text-sm">{formatDate(record.date)}</div>
                        <div className="text-xs sm:text-sm text-gray-600">
                          {record.checkIn && `In: ${formatTime(record.checkIn)}`}
                          {record.checkOut && ` • Out: ${formatTime(record.checkOut)}`}
                        </div>
                        {record.workingHours > 0 && (
                          <div className="text-xs sm:text-sm text-gray-600">
                            {record.workingHours.toFixed(1)} hours worked
                          </div>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <Badge className={getStatusBadge(record.status) + " text-xs rounded-lg"}>
                          {record.status.replace('_', ' ')}
                        </Badge>
                        {record.location && (
                          <div className="flex items-center text-xs text-gray-500">
                            <MapPin className="h-3 w-3 mr-1" />
                            Located
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {attendanceRecords.length === 0 && (
                    <div className="text-center py-12">
                      <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-gray-600 font-medium">No attendance records found</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Leave Tab */}
          <TabsContent value="leave" className="space-y-6">
            <Card className="rounded-2xl shadow-sm border-gray-200 bg-white">
              <CardHeader className="border-b border-gray-200">
                <CardTitle>Leave Requests</CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-3">
                  {leaveRequests.map((request) => (
                    <div key={request.id} className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 p-4 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors bg-white">
                      <div className="flex-1 min-w-0 space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">{request.staffName}</span>
                          <Badge className={getLeaveStatusBadge(request.status) + " text-xs rounded-lg"}>
                            {request.status}
                          </Badge>
                        </div>
                        <div className="text-gray-600">
                          {request.type.replace('_', ' ')} • {request.days} day{request.days > 1 ? 's' : ''}
                        </div>
                        <div className="text-gray-600">
                          {formatDate(request.startDate)} - {formatDate(request.endDate)}
                        </div>
                        <div className="text-gray-700">{request.reason}</div>
                        {request.rejectionReason && (
                          <div className="text-red-600 text-xs">
                            Rejection: {request.rejectionReason}
                          </div>
                        )}
                      </div>
                      
                      {canManageAll && request.status === 'pending' && (
                        <div className="flex gap-2 flex-shrink-0">
                          <Button 
                            size="sm" 
                            onClick={() => handleApproveLeave(request.id)}
                            className="h-10 bg-green-600 hover:bg-green-700 rounded-lg text-xs font-medium"
                          >
                            Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleRejectLeave(request.id)}
                            className="h-10 rounded-lg text-xs font-medium"
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {leaveRequests.length === 0 && (
                    <div className="text-center py-12">
                      <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-gray-600 font-medium">No leave requests found</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
