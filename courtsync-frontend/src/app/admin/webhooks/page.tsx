'use client';

import { Webhook, AlertTriangle } from 'lucide-react';

export default function WebhookLogsPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Webhook Logs</h1>
        <p className="text-text-secondary text-sm mt-1">Payment gateway webhook events</p>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-6">
          <AlertTriangle className="w-5 h-5 text-yellow-400" />
          <p className="text-sm text-yellow-400">
            Webhook logging is not yet implemented
          </p>
        </div>

        {/* Empty table structure */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                  Timestamp
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                  Event
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                  Status
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                  Payment ID
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                  Payload
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={5} className="px-4 py-16 text-center">
                  <Webhook className="w-12 h-12 text-text-muted mx-auto mb-3" />
                  <p className="text-text-secondary text-sm">No webhook logs available</p>
                  <p className="text-text-muted text-xs mt-1">
                    The webhook logging system has not been implemented yet
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
