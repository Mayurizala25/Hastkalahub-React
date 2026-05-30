import React from 'react';
import './OrderTimeline.css';

const ORDER_STATUS_CONFIG = {
  pending: { label: 'Pending', icon: '📋', color: '#FFA500' },
  accepted: { label: 'Accepted', icon: '✓', color: '#4CAF50' },
  processing: { label: 'Processing', icon: '⚙️', color: '#2196F3' },
  packed: { label: 'Packed', icon: '📦', color: '#9C27B0' },
  shipped: { label: 'Shipped', icon: '🚚', color: '#FF6F00' },
  out_for_delivery: { label: 'Out for Delivery', icon: '📍', color: '#FF5722' },
  delivered: { label: 'Delivered', icon: '🎉', color: '#4CAF50' },
  cancelled: { label: 'Cancelled', icon: '✕', color: '#F44336' },
  returned: { label: 'Returned', icon: '↩️', color: '#795548' },
};

const OrderTimeline = ({ order, compact = false }) => {
  if (!order || !order.timeline || order.timeline.length === 0) {
    return null;
  }

  // Sort timeline by timestamp, oldest first
  const sortedTimeline = [...order.timeline].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  );

  // Determine the sequence of steps
  const statusSequence = [
    'pending',
    'accepted',
    'processing',
    'packed',
    'shipped',
    'out_for_delivery',
    'delivered',
  ];

  const currentStatusIndex = statusSequence.indexOf(order.status);
  const completedStatuses = statusSequence.slice(0, currentStatusIndex + 1);

  if (compact) {
    return (
      <div className="order-timeline compact">
        <div className="timeline-header">
          <h4>Order Status</h4>
          <span className="current-status">{ORDER_STATUS_CONFIG[order.status]?.label || 'Pending'}</span>
        </div>
        <div className="timeline-compact">
          {statusSequence.map((status, idx) => {
            const isCompleted = completedStatuses.includes(status);
            const isCurrent = order.status === status;
            return (
              <div
                key={status}
                className={`timeline-dot ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
                title={ORDER_STATUS_CONFIG[status]?.label}
              >
                {isCompleted && '✓'}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="order-timeline">
      <div className="timeline-header">
        <h3>Order Progress</h3>
        <span className="current-status">
          {ORDER_STATUS_CONFIG[order.status]?.icon} {ORDER_STATUS_CONFIG[order.status]?.label || 'Pending'}
        </span>
      </div>

      <div className="timeline-events">
        {sortedTimeline.map((event, idx) => {
          const config = ORDER_STATUS_CONFIG[event.status] || { label: event.status, icon: '📌', color: '#999' };
          const isLast = idx === sortedTimeline.length - 1;
          const isCurrent = order.status === event.status;

          return (
            <div
              key={idx}
              className={`timeline-event ${isCurrent ? 'current' : ''} ${isLast ? 'last' : ''}`}
            >
              <div className="event-dot" style={{ borderColor: config.color, backgroundColor: isCurrent ? config.color : '#fff' }}>
                <span className="event-icon">{config.icon}</span>
              </div>

              <div className="event-content">
                <div className="event-header">
                  <span className="event-status" style={{ color: config.color }}>
                    {config.label}
                  </span>
                  <span className="event-time">
                    {new Date(event.timestamp).toLocaleString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {event.notes && <p className="event-notes">{event.notes}</p>}

                {event.updatedBy && event.updatedBy !== 'system' && (
                  <span className="event-updater">
                    Updated by {event.updatedBy}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {order.estimatedDelivery && order.status !== 'delivered' && order.status !== 'cancelled' && (
        <div className="estimated-delivery">
          <span className="emoji">📅</span>
          <span>
            Estimated Delivery:{' '}
            <strong>
              {new Date(order.estimatedDelivery).toLocaleDateString('en-IN', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
};

export default OrderTimeline;
