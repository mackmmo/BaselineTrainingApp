import React from 'react';
import { Button } from '../../components/ui/button.jsx';
import { climbingRecords, recordFields } from './climbingRecords.js';
export function ClimbingRecords({
  sessions,
  onInspect,
  activities,
  fields = Object.keys(recordFields),
}) {
  const rows = climbingRecords(sessions, activities);
  const columns = Object.keys(recordFields).filter((key) => fields.includes(key));
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">All Time · completed sends · V grades / YDS</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b">
              <th className="text-left py-2 font-medium">Climbing</th>
              {columns
                .map((key) => recordFields[key])
                .map((label) => (
                  <th className="text-right py-2 font-medium" key={label}>
                    {label}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b last:border-0">
                <th className="text-left py-3 pr-2 font-medium">{row.label}</th>
                {columns.map((key) => {
                  const record = row.records[key];
                  return (
                    <td key={key} className="text-right py-2">
                      {record ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-auto px-1 py-1 text-xs font-semibold"
                          title={`${record.name || 'Unnamed climb'} · ${record.date}`}
                          aria-label={`${row.label} ${key} record: ${record.grade}, ${record.name || 'unnamed climb'}, ${record.date}. View session`}
                          onClick={() => onInspect(record.sessionId)}
                        >
                          {record.grade}
                        </Button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.some((row) => columns.some((key) => row.records[key])) && (
        <p className="text-sm text-muted-foreground">
          No records for the selected activities and fields.
        </p>
      )}
    </div>
  );
}
