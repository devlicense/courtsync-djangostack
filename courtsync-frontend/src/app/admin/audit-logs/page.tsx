'use client';

import { FileText, AlertTriangle } from 'lucide-react';

export default function AuditLogsPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Audit Logs</h1>
        <p className="text-text-secondary text-sm mt-1">System activity and change logs</p>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-6">
          <AlertTriangle className="w-5 h-5 text-yellow-400" />
          <p className="text-sm text-yellow-400">
            Audit logging is not yet implemented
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
                  User
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                  Action
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                  Resource
                </th>
                <th className="text-left text-xs font-medium text-text-muted uppercase tracking-wider py-3 px-4">
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={5} className="px-4 py-16 text-center">
                  <FileText className="w-12 h-12 text-text-muted mx-auto mb-3" />
                  <p className="text-text-secondary text-sm">No audit logs available</p>
                  <p className="text-text-muted text-xs mt-1">
                    The audit logging system has not been implemented yet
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
