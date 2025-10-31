import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  ShoppingCart,
  TrendingUp,
  MessageCircle,
  Plus,
  FileText,
  Users,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function SalesExecutiveDashboard() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const accentColor = '#FBAF00';

  const cards = [
    {
      id: 'orders',
      title: 'My Orders',
      metric: '24',
      subtitle: 'Today',
      icon: ShoppingCart,
      detail: '+12% from yesterday'
    },
    {
      id: 'leads',
      title: 'Leads in Pipeline',
      metric: '18',
      subtitle: 'Active leads',
      icon: TrendingUp,
      detail: '6 pending follow-ups'
    },
    {
      id: 'quick-actions',
      title: 'Quick Actions',
      metric: '',
      subtitle: '',
      icon: Plus,
      actions: true
    },
    {
      id: 'chat',
      title: 'Chat with Team',
      metric: '3',
      subtitle: 'Unread',
      icon: MessageCircle,
      detail: 'Last message 5m ago'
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
              Sales Executive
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
            Quick access to orders, leads, and team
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
                  {!card.actions && (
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

                  {/* Quick Actions buttons */}
                  {card.actions && (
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
                        <Plus style={{ width: '16px', height: '16px' }} />
                        Create Order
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
                        <FileText style={{ width: '16px', height: '16px' }} />
                        Send Invoice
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
                        <Users style={{ width: '16px', height: '16px' }} />
                        View Customers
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
