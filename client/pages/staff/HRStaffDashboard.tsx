import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  CheckCircle,
  Calendar,
  Gift,
  UserPlus,
  Clock,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function HRStaffDashboard() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const accentColor = '#3CB878';

  const cards = [
    {
      id: 'attendance',
      title: "Today's Attendance",
      metric: '32',
      subtitle: 'Present',
      icon: CheckCircle,
      detail: '2 absent, 1 on leave'
    },
    {
      id: 'leaves',
      title: 'Leave Requests',
      metric: '5',
      subtitle: 'Pending',
      icon: Calendar,
      detail: 'Awaiting approval'
    },
    {
      id: 'birthdays',
      title: 'Upcoming Birthdays',
      metric: '3',
      subtitle: 'This week',
      icon: Gift,
      detail: 'Send wishes'
    },
    {
      id: 'add-staff',
      title: 'Add New Staff',
      metric: '',
      subtitle: '',
      icon: UserPlus,
      action: true
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-white border-b" style={{ borderColor: '#E8E8E8' }}>
        <div className="max-w-[420px] mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <BackButton />
            <h1 
              className="font-semibold text-gray-900 leading-tight"
              style={{
                fontSize: '16px',
                fontWeight: '600',
                fontFamily: 'Inter',
              }}
            >
              HR Staff
            </h1>
          </div>
          <p 
            className="text-gray-600 leading-normal"
            style={{
              fontSize: '14px',
              fontFamily: 'Inter',
              fontWeight: '500',
              color: '#666666'
            }}
          >
            Manage attendance, leaves, and team
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-[420px] mx-auto px-4 py-4">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                style={{
                  borderRadius: '12px',
                  boxShadow: 'rgba(0,0,0,0.06) 0 1px 5px',
                  overflow: 'hidden',
                  backgroundColor: '#FFFFFF',
                  border: 'none',
                  transition: 'box-shadow 0.2s'
                }}
                onMouseEnter={() => setHoveredCard(card.id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                {/* Accent stripe 4px */}
                <div
                  style={{
                    height: '4px',
                    backgroundColor: accentColor,
                    width: '100%'
                  }}
                />

                <div style={{ padding: '16px' }}>
                  {/* Card header: icon (24px) and title */}
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', alignItems: 'flex-start' }}>
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: `${accentColor}20`,
                        borderRadius: '8px',
                        flexShrink: 0
                      }}
                    >
                      <Icon
                        style={{
                          color: accentColor,
                          width: '24px',
                          height: '24px'
                        }}
                      />
                    </div>
                    <h3 
                      style={{
                        fontSize: '16px',
                        fontWeight: '600',
                        fontFamily: 'Inter',
                        color: '#111111',
                        margin: 0,
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word'
                      }}
                    >
                      {card.title}
                    </h3>
                  </div>

                  {/* Metric and subtitle */}
                  {!card.action && (
                    <div style={{ marginLeft: '36px' }}>
                      <div style={{
                        fontSize: '28px',
                        fontWeight: '700',
                        color: '#111111',
                        marginBottom: '4px'
                      }}>
                        {card.metric}
                      </div>
                      <div style={{
                        fontSize: '14px',
                        fontWeight: '500',
                        fontFamily: 'Inter',
                        color: '#666666',
                        marginBottom: '8px',
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word'
                      }}>
                        {card.subtitle}
                      </div>
                      {card.detail && (
                        <div style={{
                          fontSize: '12px',
                          fontFamily: 'Inter',
                          color: '#999999'
                        }}>
                          {card.detail}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Add Staff and Check In/Out buttons */}
                  {card.action && (
                    <div style={{ marginLeft: '36px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <Button
                        className="w-full"
                        style={{
                          height: '36px',
                          borderRadius: '8px',
                          fontWeight: '500',
                          fontSize: '14px',
                          fontFamily: 'Inter',
                          backgroundColor: accentColor,
                          color: '#FFFFFF',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px'
                        }}
                      >
                        <UserPlus style={{ width: '16px', height: '16px' }} />
                        Add New Staff
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full"
                        style={{
                          height: '36px',
                          borderRadius: '8px',
                          fontWeight: '500',
                          fontSize: '14px',
                          fontFamily: 'Inter',
                          border: `1px solid #E8E8E8`,
                          backgroundColor: '#FFFFFF',
                          color: '#111111',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px'
                        }}
                      >
                        <Clock style={{ width: '16px', height: '16px' }} />
                        Check In/Out
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer spacing */}
        <div style={{ height: '32px' }} />
      </div>
    </div>
  );
}
