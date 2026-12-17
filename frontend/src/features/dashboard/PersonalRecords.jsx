import React, { useState } from 'react';
import { ClimbingRecords } from './ClimbingRecords.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs.jsx';
import {
  AppLabel,
  AppSelect,
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../components/app-ui.jsx';
import { forcePRs } from './homeData.js';

export function PersonalRecords({ assessments, sessions, activities, fields, onInspect }) {
  const [selectedRecordGroupId, setSelectedRecordGroupId] = useState('');
  const fingerRecordGroups = forcePRs(assessments),
    selectedRecordGroup =
      fingerRecordGroups.find((group) => group.id === selectedRecordGroupId) ||
      fingerRecordGroups[0];

  const hasBothHands =
    selectedRecordGroup &&
    Object.keys(selectedRecordGroup.records).some((key) => key.endsWith(':both'));
  const hands = hasBothHands ? ['left', 'right', 'both'] : ['left', 'right'];
  return (
    <>
      <h2>Personal Records</h2>
      <Tabs defaultValue="force">
        <TabsList className="w-full mb-2">
          <TabsTrigger value="force">Finger strength</TabsTrigger>
          <TabsTrigger value="climbing">Climbing</TabsTrigger>
        </TabsList>
        <TabsContent value="force">
          <p className="muted">All-time · matching grip and edge</p>
          {selectedRecordGroup ? (
            <>
              <AppLabel>
                Setup
                <AppSelect
                  value={selectedRecordGroup.id}
                  onChange={(event) => setSelectedRecordGroupId(event.target.value)}
                >
                  {fingerRecordGroups.map((recordGroup) => (
                    <option key={recordGroup.id} value={recordGroup.id}>
                      {recordGroup.label}
                    </option>
                  ))}
                </AppSelect>
              </AppLabel>
              <Table className="pr-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Test</TableHead>
                    <TableHead>Left</TableHead>
                    <TableHead>Right</TableHead>
                    {hasBothHands && <TableHead>Both hands</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    ['peak_force', 'Peak force'],
                    ['ten_second', '10s average'],
                  ].map(([type, label]) => (
                    <TableRow key={type}>
                      <TableHead>{label}</TableHead>
                      {hands.map((hand) => {
                        const record = selectedRecordGroup.records[type + ':' + hand];
                        return (
                          <TableCell key={hand}>
                            {record ? (
                              <>
                                <strong>
                                  {record.value} {selectedRecordGroup.unit}
                                </strong>
                                <small>{record.date}</small>
                              </>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          ) : (
            <p>No completed peak-force or 10-second-average assessments yet.</p>
          )}
        </TabsContent>
        <TabsContent value="climbing">
          <ClimbingRecords
            activities={activities}
            fields={fields}
            sessions={sessions}
            onInspect={onInspect}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
