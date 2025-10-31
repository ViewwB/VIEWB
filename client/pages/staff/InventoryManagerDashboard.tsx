import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertCircle,
  Truck,
  Store,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function InventoryManagerDashboard() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const accentColor = '#2A94F9';

  const cards = [
    {
      id: 'low-stock',
      title: 'Low Stock Items',
      metric: '12',
      subtitle: 'Below threshold',
      icon: AlertCircle,
      detail: 'Requires immediate attention'
    },
    {
      id: 'reorder',
      title: 'Reorder Requests',
      metric: '8',
      subtitle: 'Pending orders',
      icon: Truck,
      detail: '3 urgent, 5 scheduled'
    },
    {
      id: 'suppliers',
      title: 'Suppliers',
      metric: '24',
      subtitle: 'Active vendors',
      icon: Store,
      detail: 'All suppliers operational'
    },
    {
      id: 'movement',
      title: 'Stock Movement',
      metric: '156',
      subtitle: 'Items moved today',
      icon: TrendingDown,
      detail: '+45% inbound vs outbound'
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
              Inventory Manager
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
            Stock levels, reorders, and supplier tracking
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
