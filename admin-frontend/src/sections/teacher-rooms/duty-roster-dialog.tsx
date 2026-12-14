"use client";

import React, { useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import toast from 'react-hot-toast';
import {
  buildDutyRosterHtml,
  buildDutyRosterPages,
  defaultDutyRosterHeader,
  formatRosterDate,
  type DutyRosterDate,
  type DutyRosterHeader,
  type DutyRosterTeacher,
} from './duty-roster-utils';

const STORAGE_KEY = 'duty-roster-header';

interface DutyRosterDialogProps {
  open: boolean;
  onClose: () => void;
  dates: DutyRosterDate[];
  rows: DutyRosterTeacher[];
}

export function DutyRosterDialog({ open, onClose, dates, rows }: DutyRosterDialogProps) {
  // Restore the last used header details
  const [header, setHeader] = useState<DutyRosterHeader>(() => {
    if (typeof window === 'undefined') return defaultDutyRosterHeader;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...defaultDutyRosterHeader, ...JSON.parse(saved) } : defaultDutyRosterHeader;
    } catch {
      return defaultDutyRosterHeader; // ignore broken storage
    }
  });
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [wasOpen, setWasOpen] = useState(false);

  const validDates = dates.filter((d) => d.date);

  // Select all dates whenever the dialog is opened
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSelectedDates(validDates.map((d) => d.date));
  }

  const setField = <K extends keyof DutyRosterHeader>(key: K, value: DutyRosterHeader[K]) =>
    setHeader((prev) => ({ ...prev, [key]: value }));

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setField('logo', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const toggleDate = (date: string) =>
    setSelectedDates((prev) => (prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]));

  const handleGenerate = () => {
    const pages = buildDutyRosterPages(dates, rows, header, selectedDates);
    if (pages.length === 0) {
      toast.error('No assigned teachers found for the selected dates');
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(header));
    } catch {
      // storage may be full (large logo) - not critical
    }

    const win = window.open('', '_blank');
    if (!win) {
      toast.error('Popup blocked. Please allow popups to export the PDF.');
      return;
    }
    win.document.open();
    win.document.write(buildDutyRosterHtml(pages, header, 'Duty Roster'));
    win.document.close();
    win.focus();
    // Wait for the logo (if any) to load before opening the print / Save as PDF dialog
    const triggerPrint = () => setTimeout(() => win.print(), 300);
    if (win.document.readyState === 'complete') triggerPrint();
    else win.addEventListener('load', triggerPrint);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Duty Roster PDF Export</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <Stack direction="row" spacing={2} alignItems="center">
              <Button variant="outlined" component="label" size="small">
                {header.logo ? 'Change Header Image' : 'Upload Header Image (optional)'}
                <input hidden accept="image/*" type="file" onChange={handleLogoChange} />
              </Button>
              {header.logo && (
                <>
                  <Box component="img" src={header.logo} alt="logo" sx={{ maxHeight: 40, maxWidth: 160 }} />
                  <Button size="small" color="error" onClick={() => setField('logo', '')}>
                    Remove
                  </Button>
                </>
              )}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField fullWidth size="small" label="College Name" value={header.collegeName}
              onChange={(e) => setField('collegeName', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField fullWidth size="small" multiline minRows={2} label="Roster Title" value={header.rosterTitle}
              onChange={(e) => setField('rosterTitle', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth size="small" label="Part, Subject, Paper" value={header.partSubjectPaper}
              onChange={(e) => setField('partSubjectPaper', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth size="small" label="SUBJECT/PAPERS" value={header.subjectPapers}
              onChange={(e) => setField('subjectPapers', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth size="small" label="Date Label" value={header.dateLabel}
              onChange={(e) => setField('dateLabel', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth size="small" type="number" label="Minimum Rows per Page" value={header.minRows}
              inputProps={{ min: 0, max: 100 }}
              onChange={(e) => setField('minRows', Math.max(0, Number(e.target.value) || 0))} />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField fullWidth size="small" label="Shift 1 Label" value={header.shift1Label}
              onChange={(e) => setField('shift1Label', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField fullWidth size="small" label="Shift 1 Time (optional)" placeholder="e.g. 10 AM - 1:00 PM"
              helperText="Blank = use date's time" value={header.shift1Time}
              onChange={(e) => setField('shift1Time', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField fullWidth size="small" label="Shift 2 Label" value={header.shift2Label}
              onChange={(e) => setField('shift2Label', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField fullWidth size="small" label="Shift 2 Time (optional)" placeholder="e.g. 2 PM - 4.30/ 5 PM"
              helperText="Blank = use date's time" value={header.shift2Time}
              onChange={(e) => setField('shift2Time', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControlLabel
              control={<Checkbox checked={header.includeVic} onChange={(e) => setField('includeVic', e.target.checked)} />}
              label="Include Venue-In-Charge row"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField fullWidth size="small" label="VIC Row Label" value={header.vicLabel} disabled={!header.includeVic}
              onChange={(e) => setField('vicLabel', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField fullWidth size="small" label="Exam Committee Room Text" value={header.ecLabel}
              onChange={(e) => setField('ecLabel', e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <FormControlLabel
              control={<Checkbox checked={header.skipEmptyShifts} onChange={(e) => setField('skipEmptyShifts', e.target.checked)} />}
              label="Skip shifts with no assigned teachers"
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Dates to export</Typography>
            {validDates.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No dates available. Add dates first.</Typography>
            ) : (
              <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1}>
                {validDates.map((d) => (
                  <FormControlLabel
                    key={d.date}
                    control={<Checkbox size="small" checked={selectedDates.includes(d.date)} onChange={() => toggleDate(d.date)} />}
                    label={formatRosterDate(d.date)}
                  />
                ))}
              </Stack>
            )}
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setHeader({ ...defaultDutyRosterHeader })} color="inherit">Reset Defaults</Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" color="primary" onClick={handleGenerate} disabled={selectedDates.length === 0}>
          Generate PDF
        </Button>
      </DialogActions>
    </Dialog>
  );
}
