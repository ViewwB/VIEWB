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
  ArrowRight
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function SalesExecutiveDashboard() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const accentColor = '#FBAF00';
  const primaryColor = '#3C2A98';

  const cards = [
    {
      id: 'orders',
      title: 'My Orders',
      metric: '24',
      subtitle: 'Today',
      icon: ShoppingCart,
      trend: '+12% from yesterday'
    },
    {
      id: 'leads',
      title: 'Leads in Pipeline',
      metric: '18',
      subtitle: 'Active leads',
      icon: TrendingUp,
      trend: '6 pending follow-ups'
    },
    {
      id: 'quick-actions',
      title: 'Quick Actions',
      metric: '',
      subtitle: 'Fast access',
      icon: Plus,
      actions: true
    },
    {
      id: 'chat',
      title: 'Chat with Team',
      metric: '3',
      subtitle: 'Unread messages',
      icon: MessageCircle,
      trend: 'Last message 5 min ago'
    }
  ];

  return (
    <div className="min-h-screen bg-white" style={{ backgroundColor: '#FFFFFF' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-200" style={{ borderColor: '#E8E8E8' }}>
        <div className="max-w-[420px] mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <BackButton />
            <h1 className="text-lg font-semibold text-gray-900" style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'Inter' }}>
              Sales Executive
            </h1>
          </div>
          <p className="text-sm text-gray-600" style={{ fontSize: '14px', fontFamily: 'Inter' }}>
            Quick access to orders, leads, and team
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-[420px] mx-auto px-4 py-4">
        <div className="space-y-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Card
                key={card.id}
                className="overflow-hidden transition-shadow duration-200 hover:shadow-md"
                style={{
                  borderRadius: '12px',
                  boxShadow: 'rgba(0,0,0,0.06) 0 1px 5px',
                  border: 'none'
                }}
                onMouseEnter={() => setHoveredCard(card.id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                {/* Accent stripe */}
                <div
                  style={{
                    height: '4px',
                    backgroundColor: accentColor,
                    width: '100%'
                  }}
                />

                <CardContent className="p-4" style={{ padding: '16px' }}>
                  {/* Card header with icon and title */}
                  <div className="flex gap-3 mb-3" style={{ marginBottom: '12px' }}>
                    <div
                      className="flex-shrink-0 flex items-center justify-center"
                      style={{
                        width: '24px',
                        height: '24px',
                        backgroundColor: `${accentColor}20`,
                        borderRadius: '8px'
                      }}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{ color: accentColor, width: '24px', height: '24px' }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 text-sm" style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'Inter' }}>
                        {card.title}
                      </h3>
                    </div>
                  </div>

                  {/* Metric and subtitle */}
                  {!card.actions && (
                    <div className="ml-9 mb-2">
                      <div className="text-2xl font-bold text-gray-900 mb-1">
                        {card.metric}
                      </div>
                      <div className="text-xs text-gray-600 mb-2" style={{ fontSize: '14px', fontFamily: 'Inter' }}>
                        {card.subtitle}
                      </div>
                      {card.trend && (
                        <div className="text-xs text-gray-500" style={{ fontSize: '12px', fontFamily: 'Inter' }}>
                          {card.trend}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick Actions buttons */}
                  {card.actions && (
                    <div className="ml-9 space-y-2">
                      <Button
                        className="w-full h-9 rounded-lg font-medium text-sm"
                        style={{
                          backgroundColor: accentColor,
                          color: '#FFFFFF',
                          fontSize: '14px'
                        }}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Create Order
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full h-9 rounded-lg font-medium text-sm border border-gray-200"
                        style={{
                          fontSize: '14px',
                          borderColor: '#E8E8E8'
                        }}
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Send Invoice
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full h-9 rounded-lg font-medium text-sm border border-gray-200"
                        style={{
                          fontSize: '14px',
                          borderColor: '#E8E8E8'
                        }}
                      >
                        <Users className="w-4 h-4 mr-2" />
                        View Customers
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Footer spacing */}
        <div className="h-8" />
      </div>
    </div>
  );
}
