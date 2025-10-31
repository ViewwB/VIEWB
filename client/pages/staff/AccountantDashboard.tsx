import React, { useState } from 'react';
import {
  FileText,
  DollarSign,
  TrendingDown,
  BarChart3,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function AccountantDashboard() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const accentColor = '#6A4FF7';

  const cards = [
    {
      id: 'invoices',
      title: 'Pending Invoices',
      metric: '18',
      subtitle: 'Awaiting payment',
      icon: FileText,
      detail: 'Total value: ₹45,320'
    },
    {
      id: 'payments',
      title: 'Payments Received Today',
      metric: '₹12,500',
      subtitle: 'Income today',
      icon: DollarSign,
      detail: '5 transactions completed'
    },
    {
      id: 'expenses',
      title: 'Expense Summary',
      metric: '₹28,750',
      subtitle: 'This month',
      icon: TrendingDown,
      detail: '+8% vs last month'
    },
    {
      id: 'reports',
      title: 'Financial Reports',
      metric: '12',
      subtitle: 'Available reports',
      icon: BarChart3,
      detail: 'Last updated today'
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
              Accountant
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
            Invoices, payments, and expense tracking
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
