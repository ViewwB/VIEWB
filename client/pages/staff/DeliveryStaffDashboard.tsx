import React, { useState } from 'react';
import {
  Package,
  Clock,
  CheckCircle,
  TrendingUp,
  MapPin,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function DeliveryStaffDashboard() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const accentColor = '#9E9E9E';

  const cards = [
    {
      id: 'assigned',
      title: 'Deliveries Assigned',
      metric: '12',
      subtitle: 'For today',
      icon: Package,
      detail: '8 completed, 4 pending'
    },
    {
      id: 'pending',
      title: 'Pending Deliveries',
      metric: '4',
      subtitle: 'Remaining drops',
      icon: Clock,
      detail: '2.5 hours average time'
    },
    {
      id: 'mark',
      title: 'Mark Delivered',
      metric: '',
      subtitle: 'Update status',
      icon: CheckCircle,
      isActionCard: true,
      detail: 'Quick action for completed deliveries'
    },
    {
      id: 'performance',
      title: 'Delivery Performance',
      metric: '94%',
      subtitle: 'On-time rate',
      icon: TrendingUp,
      detail: '+6% improvement this week'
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
              Delivery Staff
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
            View and update your daily deliveries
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
                  transition: 'box-shadow 0.2s',
                  cursor: card.isActionCard ? 'pointer' : 'default'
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

                  {/* Metric and subtitle - or action content */}
                  <div style={{ marginLeft: '36px' }}>
                    {!card.isActionCard ? (
                      <>
                        <div style={{
                          fontSize: '28px',
                          fontWeight: '700',
                          color: '#111111',
                          marginBottom: '4px',
                          wordWrap: 'break-word',
                          overflowWrap: 'break-word'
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
                            color: '#999999',
                            wordWrap: 'break-word',
                            overflowWrap: 'break-word'
                          }}>
                            {card.detail}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div style={{
                          fontSize: '14px',
                          fontWeight: '500',
                          fontFamily: 'Inter',
                          color: '#666666',
                          marginBottom: '12px',
                          wordWrap: 'break-word',
                          overflowWrap: 'break-word'
                        }}>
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
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#8E8E8E')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = accentColor)}
                        >
                          <MapPin style={{ width: '16px', height: '16px' }} />
                          Mark as Delivered
                        </button>
                        {card.detail && (
                          <div style={{
                            fontSize: '12px',
                            fontFamily: 'Inter',
                            color: '#999999',
                            marginTop: '8px',
                            wordWrap: 'break-word',
                            overflowWrap: 'break-word'
                          }}>
                            {card.detail}
                          </div>
                        )}
                      </>
                    )}
                  </div>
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
