import React, { useState } from 'react';
import {
  CheckCircle,
  Calendar,
  Gift,
  UserPlus,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function HRStaffDashboardShopOwner() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const accentColor = '#3CB878';

  const cards = [
    {
      id: 'attendance',
      title: "Today's Attendance",
      metric: '8',
      subtitle: 'Present',
      icon: CheckCircle,
      detail: '2 absent, 1 on leave'
    },
    {
      id: 'leaves',
      title: 'Leave Requests',
      metric: '2',
      subtitle: 'Pending approval',
      icon: Calendar,
      detail: 'Due tomorrow'
    },
    {
      id: 'birthdays',
      title: 'Birthdays',
      metric: '1',
      subtitle: 'This week',
      icon: Gift,
      detail: 'Send wishes'
    },
    {
      id: 'add-staff',
      title: 'Add Staff',
      metric: '',
      subtitle: 'Quick action',
      icon: UserPlus,
      isActionCard: true,
      detail: 'Add new team member'
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-white border-b" style={{ borderColor: '#E8E8E8' }}>
        <div className="max-w-[420px] mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <BackButton />
            <h1 style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'Inter', color: '#111111', margin: 0 }}>
              HR Staff – Shop Owner
            </h1>
          </div>
          <p style={{ fontSize: '14px', fontFamily: 'Inter', fontWeight: '500', color: '#666666', margin: 0 }}>
            Store staff and attendance management
          </p>
        </div>
      </div>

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
                  transition: 'box-shadow 0.2s',
                  cursor: card.isActionCard ? 'pointer' : 'default'
                }}
                onMouseEnter={() => setHoveredCard(card.id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                <div style={{ height: '4px', backgroundColor: accentColor, width: '100%' }} />
                <div style={{ padding: '16px' }}>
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
                      <Icon style={{ color: accentColor, width: '24px', height: '24px' }} />
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'Inter', color: '#111111', margin: 0, wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                      {card.title}
                    </h3>
                  </div>

                  <div style={{ marginLeft: '36px' }}>
                    {!card.isActionCard ? (
                      <>
                        <div style={{ fontSize: '28px', fontWeight: '700', color: '#111111', marginBottom: '4px', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                          {card.metric}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: '500', fontFamily: 'Inter', color: '#666666', marginBottom: '8px', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                          {card.subtitle}
                        </div>
                        {card.detail && <div style={{ fontSize: '12px', fontFamily: 'Inter', color: '#999999', wordWrap: 'break-word', overflowWrap: 'break-word' }}>{card.detail}</div>}
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: '14px', fontWeight: '500', fontFamily: 'Inter', color: '#666666', marginBottom: '12px', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                          {card.subtitle}
                        </div>
                        <button
                          style={{
                            width: '100%',
                            padding: '12px 16px',
                            backgroundColor: accentColor,
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '14px',
                            fontWeight: '500',
                            fontFamily: 'Inter',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            transition: 'background-color 0.2s'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#2A7C5E')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = accentColor)}
                        >
                          <UserPlus style={{ width: '16px', height: '16px' }} />
                          Add Staff
                        </button>
                        {card.detail && <div style={{ fontSize: '12px', fontFamily: 'Inter', color: '#999999', marginTop: '8px', wordWrap: 'break-word', overflowWrap: 'break-word' }}>{card.detail}</div>}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ height: '32px' }} />
      </div>
    </div>
  );
}
