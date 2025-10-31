import React, { useState } from 'react';
import {
  Zap,
  CheckSquare,
  Package,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function ProductionStaffDashboard() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const accentColor = '#607D8B';

  const cards = [
    {
      id: 'batches',
      title: 'Active Batches',
      metric: '7',
      subtitle: 'In progress',
      icon: Zap,
      detail: '3 nearing completion'
    },
    {
      id: 'tasks',
      title: 'Pending Tasks',
      metric: '14',
      subtitle: "Today's workload",
      icon: CheckSquare,
      detail: '6 assigned, 8 waiting'
    },
    {
      id: 'material',
      title: 'Raw Material Needed',
      metric: '5',
      subtitle: 'Items short',
      icon: Package,
      detail: '2 critical shortages'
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
              Production Staff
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
            Track batches and material needs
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
