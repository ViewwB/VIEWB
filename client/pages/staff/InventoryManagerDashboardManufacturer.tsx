import React, { useState } from 'react';
import {
  Package,
  Truck,
  Store,
  ArrowRightLeft,
} from 'lucide-react';
import BackButton from '@/components/BackButton';

export default function InventoryManagerDashboardManufacturer() {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const accentColor = '#2A94F9';

  const cards = [
    {
      id: 'material-stock',
      title: 'Material Stock Levels',
      metric: '24',
      subtitle: 'Raw materials tracked',
      icon: Package,
      detail: '3 items critical'
    },
    {
      id: 'purchase-orders',
      title: 'Pending Purchase Orders',
      metric: '6',
      subtitle: 'Awaiting delivery',
      icon: Truck,
      detail: '2 overdue, 4 in transit'
    },
    {
      id: 'suppliers',
      title: 'Suppliers',
      metric: '18',
      subtitle: 'Raw material vendors',
      icon: Store,
      detail: 'All active'
    },
    {
      id: 'transfers',
      title: 'Stock Transfer',
      metric: '156',
      subtitle: 'Units moved today',
      icon: ArrowRightLeft,
      detail: 'Between warehouses'
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-white border-b" style={{ borderColor: '#E8E8E8' }}>
        <div className="max-w-[420px] mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <BackButton />
            <h1 style={{ fontSize: '16px', fontWeight: '600', fontFamily: 'Inter', color: '#111111', margin: 0 }}>
              Inventory Manager – Manufacturer
            </h1>
          </div>
          <p style={{ fontSize: '14px', fontFamily: 'Inter', fontWeight: '500', color: '#666666', margin: 0 }}>
            Raw materials and warehouse control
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
                  transition: 'box-shadow 0.2s'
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
                    <div style={{ fontSize: '28px', fontWeight: '700', color: '#111111', marginBottom: '4px', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                      {card.metric}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '500', fontFamily: 'Inter', color: '#666666', marginBottom: '8px', wordWrap: 'break-word', overflowWrap: 'break-word' }}>
                      {card.subtitle}
                    </div>
                    {card.detail && <div style={{ fontSize: '12px', fontFamily: 'Inter', color: '#999999', wordWrap: 'break-word', overflowWrap: 'break-word' }}>{card.detail}</div>}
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
